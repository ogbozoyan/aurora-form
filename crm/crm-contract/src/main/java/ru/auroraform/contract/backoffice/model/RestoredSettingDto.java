package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
@Schema(name = "Restored")
public class RestoredSettingDto {
    private String key;
    private int version;
}
