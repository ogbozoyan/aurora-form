package ru.auroraform.settings.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import jakarta.validation.constraints.Min;
import lombok.Value;

@Value
public class CoreSettingData implements SettingsData {
    @Min(1)
    int pageSize;

    @JsonCreator(mode = JsonCreator.Mode.PROPERTIES)
    public CoreSettingData(int pageSize) {
        this.pageSize = pageSize;
    }
}
