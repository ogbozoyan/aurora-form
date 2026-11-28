package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(name = "Item")
public class SettingSummaryDto {
    String key;
    int version;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;
}
