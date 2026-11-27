package ru.auroraform.common.request.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;
import ru.auroraform.common.request.headers.CommonErrorCode;

@Getter
@ResponseStatus(HttpStatus.BAD_REQUEST)
public class BadRequestException extends RuntimeException {
    private final CommonErrorCode code;
    private final Object[] arguments;

    public BadRequestException(CommonErrorCode code, Object... arguments) {
        super(code.name());
        this.code = code;
        this.arguments = arguments;
    }
}
