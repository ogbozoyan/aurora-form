package ru.auroraform.common.outbox;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface OutboxTaskService {
    List<OutboxTask> findNewOutboxTasksAndLock(int limit, Set<OutboxTaskType> taskTypes);

    OutboxTask createNewOutboxTask(UUID entityId, OutboxTaskData data);

    OutboxTask createNewOutboxTaskWithExpiresAt(UUID entityId, OutboxTaskData taskData, OffsetDateTime expiresAt);

    OutboxTask createNewOutboxTaskWithExpiresAt(UUID entityId, OutboxTaskData taskData, OffsetDateTime startAfterAt, OffsetDateTime expiresAt);

    OutboxTask createNewOutboxTask(UUID entityId, OutboxTaskData data, OffsetDateTime startAfterAt);

    void changerStartAfterOrError(Collection<OutboxTask> outboxTasks);

    void changerStartAfterOrError(OutboxTask outboxTask);

    List<OutboxTaskTypeCounter> countTypesByStatuses(Set<OutboxTaskStatus> outboxTaskStatuses);

    List<OutboxTaskTypeCounter> getMetricsView();

    void refreshMetricsView();
}
