package ru.auroraform.common.request.headers;

import lombok.RequiredArgsConstructor;
import ru.auroraform.common.request.context.HttpHeadersContext;
import ru.auroraform.common.request.exception.BadRequestException;

import java.util.Optional;
import java.util.UUID;

@RequiredArgsConstructor
public class UuidHeaderProvider {
    private final String headerName;
    private final CommonErrorCode missingErrorCode;

    public UuidHeaderProvider(String headerName) {
        this(headerName, HeaderErrorCode.MISSING_PARAM);
    }

    public UUID get() {
        return find().orElse(null);
    }

    public UUID getOrThrow() {
        return find().orElseThrow(() -> new BadRequestException(missingErrorCode, headerName));
    }

    public Optional<UUID> find() {
        return Optional.ofNullable(HttpHeadersContext.get(headerName)).map(UUID::fromString);
    }
}
