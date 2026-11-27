package ru.auroraform.usecase.settings;

import org.springframework.stereotype.Service;
import ru.auroraform.domains.settings.SettingsType;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class SettingsReplicationService {

    private final SettingsRepository repository;
    private final ObjectMapper objectMapper;
    private final Map<String, SettingsType<?>> types;

    public SettingsReplicationService(SettingsRepository repository, ObjectMapper objectMapper, List<SettingsType<?>> types) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.types = types.stream().collect(Collectors.toUnmodifiableMap(SettingsType::key, Function.identity()));
    }

    public void updateSettings(String key, String json) {
        SettingsType<?> type = types.get(key);
        if (type == null) {
            throw new IllegalArgumentException("Unknown settings key: " + key);
        }
        if (objectMapper.readValue(json, type.valueType()) == null) {
            throw new IllegalArgumentException("Settings value is required for key: " + key);
        }
        repository.save(key, json);
    }
}
