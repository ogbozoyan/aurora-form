package ru.auroraform.common.version;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

@RequestMapping("/api/v0/common")
@Tag(name = "Frontend Common", description = "Общие операции FrontApi")
public interface FrontendCommonApi {

    @Operation(summary = "Получить версию приложения")
    @ApiResponse(responseCode = "200", description = "Версия приложения", useReturnTypeSchema = true)
    @GetMapping(value = "/version", produces = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<DevVersionInfo> version();
}
