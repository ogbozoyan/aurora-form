package ru.auroraform.common.outbox;

import lombok.Data;

@Data
public class OutboxTaskErrorData {
    private String errorMessage;
    private String errorStackTrace;
    private String responseStatusCode;
    private String responseBody;
}
