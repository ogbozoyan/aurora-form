package ru.auroraform.contract.backoffice.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.EqualsAndHashCode;
import ru.auroraform.common.contract.PageDTO;

@EqualsAndHashCode(callSuper = true)
@Data
@Schema(name = "Page")
public class SettingsPageDto extends PageDTO<SettingSummaryDto> {
}
