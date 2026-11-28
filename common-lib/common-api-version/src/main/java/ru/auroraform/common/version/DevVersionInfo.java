package ru.auroraform.common.version;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Value;

import java.time.OffsetDateTime;

@JsonInclude(JsonInclude.Include.NON_EMPTY)
@Value
public class DevVersionInfo {
    @Schema(nullable = true)
    String version;
    @Schema(nullable = true)
    String configVersion;
    @Schema(nullable = true)
    OffsetDateTime date;
    @Schema(nullable = true)
    String stand;
    @Schema(nullable = true)
    OffsetDateTime startupDate;
    @Schema(nullable = true)
    String commitHash;
    @Schema(nullable = true)
    String commitHashShort;
}
