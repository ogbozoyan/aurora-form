package ru.auroraform.common.outbox.config;

import lombok.Data;

import java.time.Duration;

@Data
public class OutboxBatchProperties {
    private String cron;
    private int limit = 10;
    private Integer maxAttempts;
    private Duration timeToRepeatAfterFailAttempt;
}
