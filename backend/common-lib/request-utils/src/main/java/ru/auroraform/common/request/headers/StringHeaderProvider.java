package ru.auroraform.common.request.headers;

import lombok.RequiredArgsConstructor;
import ru.auroraform.common.request.context.HttpHeadersContext;
import ru.auroraform.common.request.exception.BadRequestException;

import java.util.Optional;

@RequiredArgsConstructor
public class StringHeaderProvider {
    private final String headerName;
    private final CommonErrorCode missingErrorCode;

    public StringHeaderProvider(String headerName) {
        this(headerName, HeaderErrorCode.MISSING_PARAM);
    }

    public String get() {
        return find().orElse(null);
    }

    public String getOrThrow() {
        return find().orElseThrow(() -> new BadRequestException(missingErrorCode, headerName));
    }

    public Optional<String> find() {
        return Optional.ofNullable(HttpHeadersContext.get(headerName));
    }
}
