package ru.auroraform.domains.settings;

import java.util.Objects;

public record SettingsType<T>(String key, Class<T> valueType) {

    public SettingsType {
        if (key == null || key.isBlank()) {
            throw new IllegalArgumentException("Settings key is required");
        }
        Objects.requireNonNull(valueType);
    }
}
