package ru.auroraform.settings.service;

import com.github.victools.jsonschema.generator.Option;
import com.github.victools.jsonschema.generator.OptionPreset;
import com.github.victools.jsonschema.generator.SchemaGenerator;
import com.github.victools.jsonschema.generator.SchemaGeneratorConfigBuilder;
import com.github.victools.jsonschema.generator.SchemaVersion;
import com.github.victools.jsonschema.module.jakarta.validation.JakartaValidationModule;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.auroraform.common.audit.Audit;
import ru.auroraform.contract.backoffice.model.SettingDto;
import ru.auroraform.contract.backoffice.model.SettingSummaryDto;
import ru.auroraform.settings.model.SettingsData;
import ru.auroraform.settings.model.SettingsType;
import ru.auroraform.settings.repository.SettingHistoryRepository;
import ru.auroraform.settings.repository.SettingsRepository;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.MapperFeature;
import tools.jackson.databind.ObjectMapper;

import java.util.Arrays;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Supplier;

@Service
@Slf4j
public class SettingsService {
    private final SettingsRepository repository;
    private final SettingHistoryRepository history;
    private final ObjectMapper mapper;
    private final ObjectMapper validationMapper;
    private final Validator validator;

    public SettingsService(SettingsRepository repository, SettingHistoryRepository history, ObjectMapper mapper, Validator validator) {
        this.repository = repository;
        this.history = history;
        this.mapper = mapper;
        this.validationMapper = mapper.rebuild()
            .disable(MapperFeature.ALLOW_COERCION_OF_SCALARS)
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT)
            .build();
        this.validator = validator;
    }

    private static OptimisticLockingFailureException conflict() {
        return new OptimisticLockingFailureException("Settings version changed");
    }

    public Optional<SettingsData> findSettings(SettingsType type) {
        return repository.findActive(type.name()).map(setting -> {
            try {
                return mapper.treeToValue(setting.getData(), type.getClazz());
            } catch (JacksonException exception) {
                log.warn("Cannot read settings for key {} ({})", type.name(), exception.getClass().getSimpleName());
                return null;
            }
        });
    }

    public SettingsData getOrDefault(SettingsType type, Supplier<? extends SettingsData> defaults) {
        return findSettings(type).orElseGet(() -> type.getClazz().cast(defaults.get()));
    }

    @Transactional
    public void save(SettingsType type, SettingsData value) {
        repository.upsert(type.name(), mapper.valueToTree(type.getClazz().cast(Objects.requireNonNull(value))), true);
    }

    @Transactional
    public void updateSettings(String key, String json) {
        SettingsType type = SettingsType.valueOf(key);
        JsonNode data = mapper.readTree(json);
        if (mapper.treeToValue(data, type.getClazz()) == null) {
            throw new IllegalArgumentException("Settings value is required for key: " + key);
        }
        repository.upsert(key, data, true);
    }

    public List<SettingSummaryDto> list() {
        return repository.findActiveSummaries(Arrays.stream(SettingsType.values()).map(Enum::name).toList());
    }

    public SettingDto get(SettingsType type) {
        return repository.findActive(type.name()).orElseThrow(() -> new NoSuchElementException("Setting does not exist"));
    }

    public JsonNode schema(SettingsType type, SchemaVersion version) {
        SchemaGeneratorConfigBuilder config = new SchemaGeneratorConfigBuilder(version, OptionPreset.PLAIN_JSON)
            .with(new JakartaValidationModule())
            .with(Option.FORBIDDEN_ADDITIONAL_PROPERTIES_BY_DEFAULT);
        config.forFields().withRequiredCheck(field -> field.getType().isPrimitive());
        return new SchemaGenerator(config.build()).generateSchema(type.getClazz());
    }

    @Audit(value = "SETTINGS", entityIdPath = "#type.name()", requestDataPath = "{'version': #result.version, 'data': #result.data}")
    @Transactional
    public SettingDto update(SettingsType type, JsonNode data, String ifMatch) {
        JsonNode value = validate(type, data);
        if (ifMatch == null) {
            if (repository.findActive(type.name()).isPresent()) {
                throw new IllegalArgumentException("If-Match is required to update an existing setting");
            }
            if (repository.upsert(type.name(), value, false) == 0) {
                throw conflict();
            }
            return get(type);
        }
        SettingDto current = get(type);
        String tag = "\"" + current.getVersion() + "\"";
        if (!tag.equals(ifMatch) && !("W/" + tag).equals(ifMatch)) {
            throw conflict();
        }
        return replace(type, value, current.getVersion());
    }

    @Audit(value = "SETTINGS", entityIdPath = "#type.name()", requestDataPath = "{'version': #result.version, 'data': #result.data}")
    @Transactional
    public SettingDto revert(SettingsType type, Integer requestedVersion) {
        if (requestedVersion != null && requestedVersion < 1) {
            throw new IllegalArgumentException("Version must be positive");
        }
        SettingDto current = get(type);
        int target = requestedVersion == null
            ? current.getVersion() - 1
            : requestedVersion;
        if (target < 2) {
            throw new OptimisticLockingFailureException("Restore is available from version 2");
        }
        JsonNode snapshot = history.findValue(type.name(), target)
            .orElseThrow(() -> new NoSuchElementException("Settings version does not exist"));
        return replace(type, validate(type, snapshot), current.getVersion());
    }

    private SettingDto replace(SettingsType type, JsonNode value, int expectedVersion) {
        if (repository.replace(type.name(), value, expectedVersion) == 0) {
            throw conflict();
        }
        return get(type);
    }

    private JsonNode validate(SettingsType type, JsonNode data) {
        if (data == null || !data.isObject()) {
            throw new IllegalArgumentException("Settings data must be a JSON object");
        }
        SettingsData value;
        try {
            value = validationMapper.treeToValue(data, type.getClazz());
        } catch (JacksonException invalid) {
            throw new IllegalArgumentException("Invalid settings data", invalid);
        }
        Set<ConstraintViolation<SettingsData>> violations = validator.validate(value);
        if (!violations.isEmpty()) {
            ConstraintViolation<SettingsData> violation = violations.iterator().next();
            throw new IllegalArgumentException(violation.getPropertyPath() + ": " + violation.getMessage());
        }
        return mapper.valueToTree(value);
    }
}
