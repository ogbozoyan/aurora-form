package ru.auroraform.common.outbox;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.SchedulingConfigurer;
import org.springframework.scheduling.config.ScheduledTaskRegistrar;
import ru.auroraform.common.outbox.config.OutboxProperties;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@RequiredArgsConstructor
public class OutboxTaskBatchScheduler implements SchedulingConfigurer {
    private final OutboxProperties properties;
    private final OutboxTaskService service;
    private final OutboxTaskExecutorRegistry registry;
    private final OutboxTaskRepository repository;
    private final MetricsOutboxService metrics;

    @Override
    public void configureTasks(ScheduledTaskRegistrar registrar) {
        for (OutboxTaskType type : registry.getBatchOutboxTaskTypes()) {
            String cron = properties.getOutboxBatchPropertiesByTaskType(type).getCron();
            registrar.addCronTask(() -> batchTypeProcess(type), cron == null
                ? properties.getCron()
                : cron);
        }
    }

    public void batchTypeProcess(OutboxTaskType type) {
        int limit = properties.getOutboxBatchPropertiesByTaskType(type).getLimit();
        while (true) {
            List<OutboxTask> tasks = service.findNewOutboxTasksAndLock(limit, Set.of(type));
            if (tasks.isEmpty()) {
                return;
            }
            process(type, tasks);
        }
    }

    private void process(OutboxTaskType type, List<OutboxTask> tasks) {
        Instant startedAt = Instant.now();
        Set<UUID> completed;
        try {
            completed = registry.getExecutor(type).batchProcess(tasks).stream().map(OutboxTask::getId).collect(Collectors.toSet());
        } catch (RuntimeException ex) {
            log.warn("Outbox batch {} failed", type.name(), ex);
            OutboxTaskErrorData error = new OutboxTaskErrorData();
            error.setErrorMessage(ex.getMessage());
            tasks.forEach(task -> task.setErrorData(error));
            service.changerStartAfterOrError(tasks);
            return;
        }
        List<OutboxTask> successes = tasks.stream().filter(task -> completed.contains(task.getId())).toList();
        successes.forEach(task -> task.setStatus(OutboxTaskStatus.SUCCESS));
        repository.saveAll(successes);
        List<OutboxTask> failures = tasks.stream().filter(task -> !completed.contains(task.getId())).toList();
        service.changerStartAfterOrError(failures);
        metrics.batchTaskCompleted(type.name(), OutboxTaskStatus.SUCCESS, successes.size());
        metrics.batchTime(type.name(), Duration.between(startedAt, Instant.now()).dividedBy(tasks.size()));
    }
}
