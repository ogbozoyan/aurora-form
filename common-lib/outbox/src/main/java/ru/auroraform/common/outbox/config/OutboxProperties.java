package ru.auroraform.common.outbox.config;

import lombok.Data;
import org.springframework.boot.context.properties.NestedConfigurationProperty;
import ru.auroraform.common.outbox.OutboxTaskStatus;
import ru.auroraform.common.outbox.OutboxTaskType;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Data
public class OutboxProperties {
    private boolean enabled = true;
    private String metricsCron = "0 */1 * * * *";
    private String cron = "*/5 * * * * *";
    private String fixOldTasksCron = "0 */15 * * * *";
    private String expiredTasksCron = "0 0 * * * *";

    private int limit = 5;
    private Duration oldTasksAfter = Duration.ofMinutes(15);

    private int maxAttempts = 5;
    private Duration timeToRepeatAfterFailAttempt = Duration.ofMinutes(5);

    private String deleteCron = "0 0 0 * * *";
    private Duration timeToLive = Duration.ofDays(30);


    private int deleteLimit = 1000;

    @NestedConfigurationProperty
    private TaskCleanupProperties perTaskCleanup = new TaskCleanupProperties();

    private Map<OutboxTaskStatus, Duration> ttlToExpired = new HashMap<>();
    private Duration defaultTtlToExpired = Duration.ofDays(1);
    private int maxTasks = 20;

    private Map<String, OutboxBatchProperties> batchProperties = new HashMap<>();

    public OutboxBatchProperties getOutboxBatchPropertiesByTaskType(String outboxTaskType) {
        return batchProperties.get(outboxTaskType);
    }

    public OutboxBatchProperties getOutboxBatchPropertiesByTaskType(OutboxTaskType outboxTaskType) {
        return batchProperties.get(outboxTaskType.name());
    }

    public Duration getTtlToExpired(OutboxTaskStatus outboxTaskStatus) {
        return ttlToExpired.getOrDefault(outboxTaskStatus, defaultTtlToExpired);
    }
}
