package ru.auroraform.common.outbox;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import ru.auroraform.common.outbox.config.OutboxProperties;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@RequiredArgsConstructor
public class DeleteOldOutboxTaskScheduler {
    private final OutboxProperties properties;
    private final OutboxTaskRepository outboxTaskRepository;
    private final OutboxTaskLockRepository outboxTaskLockRepository;

    @Scheduled(cron = "#{@outboxProperties.deleteCron}")
    public void scheduleDeleteOldTasks() {
        runDeleteOldTask();
    }

    @Scheduled(cron = "#{@outboxProperties.perTaskCleanup.cron}")
    public void schedulePerTaskCleanUp() {
        runPerTaskCleanUp();
    }

    public int runDeleteOldTask() {
        OffsetDateTime deadline = OffsetDateTime.now().minus(properties.getTimeToLive());
        int batchSize = properties.getDeleteLimit();
        if (batchSize <= 0) {
            return 0;
        }

        log.info(
            "[scheduler] deleteOldTasks start: deadline={}, batchSize={}",
            deadline, batchSize
        );

        int totalDeleted = 0;
        int deleted;
        int iteration = 0;

        do {
            iteration++;
            deleted = outboxTaskRepository.deleteAllBy(deadline, batchSize);

            totalDeleted += deleted;

            log.debug(
                "[scheduler] deleteOld: iter={}, deleted={}, totalDeleted={}, deadline={}",
                iteration, deleted, totalDeleted, deadline
            );
        } while (deleted == batchSize);

        outboxTaskLockRepository.deleteOrphans();

        log.info("[scheduler] deleteOldTasks end, totalDeleted={}", totalDeleted);
        return totalDeleted;
    }

    public Map<String, Integer> runPerTaskCleanUp() {
        OffsetDateTime deadline = OffsetDateTime.now().minus(properties.getPerTaskCleanup().getTimeToLive());
        int batchSize = properties.getPerTaskCleanup().getLimit();
        if (batchSize <= 0) {
            return Map.of();
        }

        log.info("[scheduler] runPerTaskCleanUp start: {}", deadline);

        Map<String, Integer> deletedTasks = new HashMap<>();
        AtomicInteger totalDeleted = new AtomicInteger();
        properties.getPerTaskCleanup().getTaskStatusesForDelete()
            .forEach((taskType, statuses) -> {
                int deleted;
                int iteration = 0;
                int deletedForTask = 0;
                do {
                    iteration++;
                    deleted = outboxTaskRepository.runPerTaskCleanUp(
                        taskType, statuses, deadline, batchSize
                    );
                    totalDeleted.addAndGet(deleted);

                    deletedForTask += deleted;
                    log.debug(
                        "[scheduler] perTaskCleanup: type={}, iter={}, deleted={}, statuses={}, deadline={}",
                        taskType, iteration, deleted, statuses, deadline
                    );
                } while (deleted == batchSize);

                deletedTasks.put(taskType, deletedForTask);
            });

        outboxTaskLockRepository.deleteOrphans();

        log.info("[scheduler] runPerTaskCleanUp end, totalDeleted={}", totalDeleted.get());
        return deletedTasks;
    }
}
