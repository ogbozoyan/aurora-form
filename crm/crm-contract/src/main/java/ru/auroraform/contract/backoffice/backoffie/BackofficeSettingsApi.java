package ru.auroraform.contract.backoffice.backoffie;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import ru.auroraform.contract.backoffice.model.RestoredSettingDto;
import ru.auroraform.contract.backoffice.model.SettingDto;
import ru.auroraform.contract.backoffice.model.SettingsPageDto;
import tools.jackson.databind.JsonNode;

@Tag(name = "Настройки платформы", description = "Операции администратора платформы")
@SecurityScheme(name = "backofficeBearer", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
@SecurityRequirement(name = "backofficeBearer")
public interface BackofficeSettingsApi {
    String V0 = "/api/v0/back-office/settings";
    String V1 = "/api/v1/back-office/settings";

    @Operation(summary = "Получить активные настройки")
    @GetMapping(V0)
    SettingsPageDto list();

    @Operation(summary = "Получить значение и текущий ETag")
    @GetMapping(V0 + "/{key}")
    ResponseEntity<SettingDto> get(@PathVariable String key);

    @Operation(summary = "Получить JSON Schema настройки")
    @GetMapping(V0 + "/{key}/schema")
    JsonNode schema(@PathVariable String key, @RequestParam(defaultValue = "DRAFT_2020_12") String version);

    @Operation(operationId = "updateV1", summary = "Обновить настройку по If-Match")
    @PutMapping(V1 + "/{key}")
    ResponseEntity<SettingDto> update(@PathVariable String key, @RequestHeader(value = "If-Match", required = false) String ifMatch,
                                      @RequestBody JsonNode body);

    @Operation(summary = "Сохранить выбранную или предпоследнюю версию как новую")
    @PostMapping(V0 + "/{key}/revert")
    RestoredSettingDto revert(@PathVariable String key, @RequestParam(required = false) Integer version);
}
