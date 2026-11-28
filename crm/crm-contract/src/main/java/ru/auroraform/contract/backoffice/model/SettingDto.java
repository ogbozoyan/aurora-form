package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Value;
import tools.jackson.databind.JsonNode;

import java.time.OffsetDateTime;

@Value
@Schema(name = "Setting")
public class SettingDto {
    String key;
    int version;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;
    JsonNode data;
}
