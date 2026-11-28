package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Value;

import java.time.OffsetDateTime;

@Value
@Schema(name = "Item")
public class SettingSummaryDto {
    String key;
    int version;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;
}
