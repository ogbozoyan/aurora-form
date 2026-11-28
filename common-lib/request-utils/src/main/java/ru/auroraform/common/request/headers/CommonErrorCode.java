package ru.auroraform.common.request.headers;

public interface CommonErrorCode {
    String name();

    default String getCode() {
        return name();
    }
}
