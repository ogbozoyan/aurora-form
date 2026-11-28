package ru.auroraform.settings.controller;

import com.github.victools.jsonschema.generator.SchemaVersion;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestController;
import ru.auroraform.contract.backoffice.backoffie.BackofficeSettingsApi;
import ru.auroraform.contract.backoffice.model.RestoredSettingDto;
import ru.auroraform.contract.backoffice.model.SettingDto;
import ru.auroraform.contract.backoffice.model.SettingSummaryDto;
import ru.auroraform.contract.backoffice.model.SettingsPageDto;
import ru.auroraform.settings.model.SettingsType;
import ru.auroraform.settings.service.SettingsService;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequiredArgsConstructor
public class BackofficeSettingsController implements BackofficeSettingsApi {
    private final SettingsService settings;

    @Override
    public SettingsPageDto list() {
        List<SettingSummaryDto> items = settings.list();
        SettingsPageDto page = new SettingsPageDto();
        page.setContent(items);
        page.setNumberOfElements(items.size());
        page.setTotalElements((long) items.size());
        return page;
    }

    @Override
    public ResponseEntity<SettingDto> get(String key) {
        return response(settings.get(SettingsType.valueOf(key)));
    }

    @Override
    public JsonNode schema(String key, String version) {
        return settings.schema(SettingsType.valueOf(key), SchemaVersion.valueOf(version));
    }

    @Override
    public ResponseEntity<SettingDto> update(String key, String ifMatch, JsonNode body) {
        return response(settings.update(SettingsType.valueOf(key), body, ifMatch));
    }

    @Override
    public RestoredSettingDto revert(String key, Integer version) {
        SettingDto restored = settings.revert(SettingsType.valueOf(key), version);
        return new RestoredSettingDto(key, restored.getVersion());
    }

    private ResponseEntity<SettingDto> response(SettingDto setting) {
        return ResponseEntity.ok().eTag(Integer.toString(setting.getVersion())).body(setting);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail invalid(IllegalArgumentException error) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, error.getMessage());
    }

    @ExceptionHandler(NoSuchElementException.class)
    ProblemDetail missing(NoSuchElementException error) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, error.getMessage());
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    ProblemDetail conflict(OptimisticLockingFailureException error) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, error.getMessage());
    }
}
