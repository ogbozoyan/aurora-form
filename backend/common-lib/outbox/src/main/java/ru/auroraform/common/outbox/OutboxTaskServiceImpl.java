package ru.auroraform.common.outbox;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import ru.auroraform.common.outbox.config.OutboxBatchProperties;
import ru.auroraform.common.outbox.config.OutboxProperties;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@RequiredArgsConstructor
@Transactional
public class OutboxTaskServiceImpl implements OutboxTaskService {
    private final OutboxTaskLockRepository outboxTaskLockRepository;
    private final OutboxTaskRepository outboxTaskRepository;
    private final OutboxProperties outboxProperties;
    @Autowired(required = false)
    private MetricsOutboxService metrics;

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public List<OutboxTask> findNewOutboxTasksAndLock(int limit, Set<OutboxTaskType> taskTypes) {
        if (taskTypes == null || taskTypes.isEmpty()) {
            log.debug("outbox.findNewAndLock: skip - taskTypes is empty, limit={}", limit);
            return List.of();
        }

        Set<String> taskTypeNames = map(taskTypes);
        List<UUID> lockedEntityIds = outboxTaskLockRepository.findNewTasksAndTryToLock(taskTypeNames, limit)
            .stream()
            .map(OutboxTaskLock::getId)
            .collect(Collectors.toList());
        log.debug("outbox.findNewTasksAndTryToLock: size={}", lockedEntityIds.size());

        if (lockedEntityIds.isEmpty()) {
            return List.of();
        }
        List<OutboxTask> result = outboxTaskRepository.findNewTasksByEntityIds(taskTypeNames, lockedEntityIds);
        log.debug("outbox.findNewTasksByEntityIds: size={}", result.size());

        for (OutboxTask task : result) {
            task.setStatus(OutboxTaskStatus.IN_PROGRESS);
            if (metrics != null) {
                metrics.taskInProgress(task.getType());
            }
        }

        return outboxTaskRepository.saveAll(result);
    }

    private Set<String> map(Set<OutboxTaskType> taskTypes) {
        if (taskTypes == null || taskTypes.isEmpty()) {
            return Set.of();
        }
        return taskTypes.stream()
            .map(OutboxTaskType::name)
            .collect(Collectors.toSet());
    }

    @Override
    @Transactional
    public OutboxTask createNewOutboxTask(UUID entityId, OutboxTaskData data) {

        OutboxTask outboxTask = new OutboxTask();
        outboxTask = saveOutboxTask(entityId, data, outboxTask);

        incrementTaskCreated(data);
        return outboxTask;
    }

    @Override
    public OutboxTask createNewOutboxTaskWithExpiresAt(UUID entityId, OutboxTaskData data, OffsetDateTime expiresAt) {
        return createNewOutboxTaskWithExpiresAt(entityId, data, null, expiresAt);
    }

    @Override
    public OutboxTask createNewOutboxTaskWithExpiresAt(UUID entityId, OutboxTaskData data, OffsetDateTime startAfterAt, OffsetDateTime expiresAt) {

        OutboxTask outboxTask = new OutboxTask();
        outboxTask.setExpiresAt(expiresAt != null
            ? expiresAt
            : null);
        outboxTask.setStartAfterAt(startAfterAt != null
            ? startAfterAt
            : null);
        outboxTask = saveOutboxTask(entityId, data, outboxTask);

        incrementTaskCreated(data);

        return outboxTask;
    }

    @Override
    public OutboxTask createNewOutboxTask(UUID entityId, OutboxTaskData data, OffsetDateTime startAfterAt) {
        OutboxTask outboxTask = new OutboxTask();
        outboxTask.setStartAfterAt(startAfterAt);
        outboxTask = saveOutboxTask(entityId, data, outboxTask);

        incrementTaskCreated(data);

        return outboxTask;
    }

    @Override
    public void changerStartAfterOrError(Collection<OutboxTask> outboxTasks) {
        Set<OutboxTask> forUpdate = outboxTasks.stream()
            .map(this::incrementAttempts)
            .map(this::internalChangerStartAfterOrError)
            .collect(Collectors.toSet());
        outboxTaskRepository.saveAll(forUpdate);
    }

    @Override
    public void changerStartAfterOrError(OutboxTask outboxTask) {
        incrementAttempts(outboxTask);
        internalChangerStartAfterOrError(outboxTask);
        outboxTaskRepository.save(outboxTask);
    }

    @Override
    public List<OutboxTaskTypeCounter> countTypesByStatuses(Set<OutboxTaskStatus> outboxTaskStatuses) {
        return outboxTaskRepository.countByTypesAndStatuses(outboxTaskStatuses);
    }

    @Override
    public List<OutboxTaskTypeCounter> getMetricsView() {
        return outboxTaskRepository.getMetricsView();
    }

    @Override
    public void refreshMetricsView() {
        outboxTaskRepository.refreshMetricsViewConcurrently();
    }

    private OutboxTask incrementAttempts(OutboxTask outboxTask) {
        int attempts = outboxTask.getAttempts();
        return outboxTask.setAttempts(attempts + 1);
    }

    private OutboxTask internalChangerStartAfterOrError(OutboxTask outboxTask) {
        Optional<OutboxBatchProperties> specificProperties = Optional.ofNullable(outboxProperties.getOutboxBatchPropertiesByTaskType(outboxTask.getType()));

        int maxAttempts = specificProperties
            .map(OutboxBatchProperties::getMaxAttempts)
            .orElse(outboxProperties.getMaxAttempts());
        if (outboxTask.getAttempts() >= maxAttempts) {
            outboxTask.setStatus(OutboxTaskStatus.ERROR);
            if (metrics != null) {
                metrics.taskCompleted(outboxTask.getType(), outboxTask.getStatus());
            }
        } else {
            Duration timeToRepeatAfterFailAttempt = specificProperties
                .map(OutboxBatchProperties::getTimeToRepeatAfterFailAttempt)
                .orElse(outboxProperties.getTimeToRepeatAfterFailAttempt());
            outboxTask
                .setStartAfterAt(OffsetDateTime.now().plus(timeToRepeatAfterFailAttempt))
                .setStatus(OutboxTaskStatus.NEW);
        }
        return outboxTask;
    }

    private OutboxTask saveOutboxTask(UUID entityId, OutboxTaskData data, OutboxTask outboxTask) {
        if (data.getMdcContext() == null) {
            data.setMdcContext(MDC.getCopyOfContextMap());
        }
        outboxTask.setEntityId(entityId);
        outboxTask.setData(data);
        outboxTask.setType(data.getType().name());

        saveOutboxTaskLock(entityId);

        return outboxTaskRepository.save(outboxTask);
    }

    private void saveOutboxTaskLock(UUID entityId) {
        outboxTaskLockRepository.insert(entityId);
    }

    private void incrementTaskCreated(OutboxTaskData data) {
        if (metrics != null) {
            metrics.taskCreated(data.getType().name());
        }
    }
}
