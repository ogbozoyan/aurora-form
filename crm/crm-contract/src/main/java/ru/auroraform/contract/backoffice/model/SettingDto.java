package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import tools.jackson.databind.JsonNode;

import java.time.OffsetDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(name = "Setting")
public class SettingDto {
    private String key;
    private int version;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private JsonNode data;
}
