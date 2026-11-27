package ru.auroraform.common.outbox;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import ru.auroraform.common.outbox.config.OutboxProperties;

import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@RequiredArgsConstructor
public class OutboxTaskScheduler {
    private final OutboxProperties properties;
    private final OutboxTaskService service;
    private final OutboxTaskExecutorRegistry registry;
    private final OutboxTaskRepository repository;
    private final MetricsOutboxService metrics;

    @Scheduled(cron = "#{@outboxProperties.cron}")
    public void scheduledProcess() {
        for (OutboxTaskType type : registry.getNonbatchOutboxTaskTypes()) {
            processType(type);
        }
    }

    private void processType(OutboxTaskType type) {
        int waiting = repository.countByTypeAndStatus(type.name(), OutboxTaskStatus.WAITING);
        while (waiting < properties.getMaxTasks()) {
            List<OutboxTask> tasks = service.findNewOutboxTasksAndLock(
                Math.min(properties.getLimit(), properties.getMaxTasks() - waiting), Set.of(type));
            if (tasks.isEmpty()) {
                return;
            }
            for (OutboxTask task : tasks) {
                if (waiting >= properties.getMaxTasks()) {
                    repository.save(task.setStatus(OutboxTaskStatus.NEW));
                    continue;
                }
                process(task);
                if (task.getStatus() == OutboxTaskStatus.WAITING) {
                    waiting++;
                }
            }
        }
    }

    private void process(OutboxTask task) {
        Instant startedAt = Instant.now();
        boolean success;
        try {
            success = registry.getExecutor(task.getType()).processWithMdc(task);
        } catch (RuntimeException ex) {
            log.warn("Outbox task {} failed", task.getId(), ex);
            OutboxTaskErrorData error = new OutboxTaskErrorData();
            error.setErrorMessage(ex.getMessage());
            task.setErrorData(error);
            success = false;
        }
        if (!success) {
            service.changerStartAfterOrError(task);
            return;
        }
        if (task.getStatus() == OutboxTaskStatus.IN_PROGRESS) {
            task.setStatus(OutboxTaskStatus.SUCCESS);
        }
        repository.save(task);
        if (task.getStatus() != OutboxTaskStatus.WAITING) {
            metrics.taskCompleted(task.getType(), task.getStatus());
            metrics.timer(task.getType(), Duration.between(startedAt, Instant.now()));
        }
    }

    @Scheduled(cron = "#{@outboxProperties.metricsCron}")
    public void refreshMetrics() {
        service.refreshMetricsView();
        metrics.countAllTypesAndStatuses(service.getMetricsView());
    }

    @Scheduled(cron = "#{@outboxProperties.fixOldTasksCron}")
    public void recoverTasks() {
        repository.updateOldTasks(OutboxTaskStatus.IN_PROGRESS, OutboxTaskStatus.NEW,
            OffsetDateTime.now().minus(properties.getOldTasksAfter()));
        repository.updateExpiredTasks().stream().collect(Collectors.groupingBy(UpdatedExpiredOutboxTaskView::getType,
                Collectors.mapping(UpdatedExpiredOutboxTaskView::getEntityId, Collectors.toList())))
            .forEach((type, ids) -> {
                OutboxTaskExecutor executor = registry.getExecutor(type);
                if (executor != null) {
                    executor.processForExpired(ids);
                }
            });
    }

    @Scheduled(cron = "#{@outboxProperties.expiredTasksCron}")
    public void expireWaitingTasks() {
        OffsetDateTime deadline = OffsetDateTime.now().minus(properties.getTtlToExpired(OutboxTaskStatus.WAITING));
        for (OutboxTaskType type : registry.getNonbatchOutboxTaskTypes()) {
            int count = repository.expireOutboxTask(deadline, OutboxTaskStatus.WAITING, OutboxTaskStatus.EXPIRED, type);
            registry.getExecutor(type).postExpiredProcess(count);
        }
    }
}
