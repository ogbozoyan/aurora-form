package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Value;

@Value
@Schema(name = "Restored")
public class RestoredSettingDto {
    String key;
    int version;
}
