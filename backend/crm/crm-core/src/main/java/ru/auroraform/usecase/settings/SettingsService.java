package ru.auroraform.usecase.settings;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import ru.auroraform.domains.settings.SettingsType;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.util.Objects;
import java.util.Optional;
import java.util.function.Supplier;

@Service
public class SettingsService {

    private static final Logger log = LoggerFactory.getLogger(SettingsService.class);

    private final SettingsRepository repository;
    private final ObjectMapper objectMapper;

    public SettingsService(SettingsRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    public <T> Optional<T> findSettings(SettingsType<T> type) {
        return repository.findActiveValue(type.key()).map(json -> {
            try {
                return objectMapper.readValue(json, type.valueType());
            } catch (JacksonException exception) {
                log.warn("Cannot read settings for key {} ({})", type.key(), exception.getClass().getSimpleName());
                return null;
            }
        });
    }

    public <T> T getOrDefault(SettingsType<T> type, Supplier<? extends T> defaults) {
        return findSettings(type).orElseGet(defaults);
    }

    public <T> void save(SettingsType<T> type, T value) {
        repository.save(type.key(), objectMapper.writeValueAsString(Objects.requireNonNull(value)));
    }
}
