package ru.auroraform.common.outbox;

import java.time.Duration;
import java.util.List;

public interface MetricsOutboxService {
    void taskCreated(String type);

    void taskCompleted(String type, OutboxTaskStatus status);

    void taskInProgress(String type);

    void timer(String type, Duration duration);

    void batchTaskCompleted(String type, OutboxTaskStatus status, int count);

    void batchTime(String type, Duration duration);

    void countAllTypesAndStatuses(List<OutboxTaskTypeCounter> data);
}
