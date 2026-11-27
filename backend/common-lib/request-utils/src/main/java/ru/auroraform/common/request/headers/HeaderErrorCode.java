package ru.auroraform.common.request.headers;

public enum HeaderErrorCode implements CommonErrorCode {
    VALIDATION,
    PARAM_NOT_VALID,
    MISSING_PARAM,
    MISSING_HEADER,
    MISSING_REQUEST_PARAM
}
