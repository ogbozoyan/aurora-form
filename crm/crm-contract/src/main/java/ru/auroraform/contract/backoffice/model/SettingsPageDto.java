package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Value;

import java.util.List;

@Value
@Schema(name = "Page")
public class SettingsPageDto {
    List<SettingSummaryDto> content;
    int numberOfElements;
    long totalElements;
}
