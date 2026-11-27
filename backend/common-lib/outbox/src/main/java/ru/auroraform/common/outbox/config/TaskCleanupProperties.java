package ru.auroraform.common.outbox.config;

import lombok.Data;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Data
public class TaskCleanupProperties {
    private String cron = "0 0 0 * * *";

    private Duration timeToLive = Duration.ofDays(3);

    private int limit = 1000;

    private Map<String, List<String>> taskStatusesForDelete = new HashMap<>();
}
