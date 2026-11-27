package ru.auroraform.common.request.exception;

import lombok.Getter;
import ru.auroraform.common.request.headers.CommonErrorCode;

import java.util.List;

@Getter
public class RequestValidationException extends BadRequestException {
    private final List<ValidationError> errors;

    public RequestValidationException(CommonErrorCode code, CommonErrorCode validationErrorCode, Object... args) {
        super(code);
        this.errors = List.of(new ValidationError(validationErrorCode, args));
    }

    public record ValidationError(CommonErrorCode code, Object[] args) {
    }
}
