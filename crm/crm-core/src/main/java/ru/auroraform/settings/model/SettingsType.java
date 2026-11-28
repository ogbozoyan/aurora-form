package ru.auroraform.settings.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum SettingsType {
    CORE(CoreSettingData.class);

    private final Class<? extends SettingsData> clazz;
}
