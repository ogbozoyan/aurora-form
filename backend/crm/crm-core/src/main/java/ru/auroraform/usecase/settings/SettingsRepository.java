package ru.auroraform.usecase.settings;

import java.util.Optional;

public interface SettingsRepository {

    Optional<String> findActiveValue(String key);

    void save(String key, String json);
}
