package ru.auroraform.common.outbox;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.support.TransactionTemplate;
import ru.auroraform.testing.BaseTest;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@Import(OutboxTaskTest.Executors.class)
@TestPropertySource(properties = {
    "outbox.enabled=true",
    "outbox.cron=-",
    "outbox.metrics-cron=-",
    "outbox.fix-old-tasks-cron=-",
    "outbox.expired-tasks-cron=-",
    "outbox.delete-cron=-",
    "outbox.per-task-cleanup.cron=-",
    "outbox.batch-properties[BATCH].limit=2"
})
class OutboxTaskTest extends BaseTest {
    @Autowired
    private TransactionTemplate transaction;
    @Autowired
    private OutboxTaskService service;
    @Autowired
    private OutboxTaskRepository tasks;
    @Autowired
    private OutboxTaskScheduler scheduler;
    @Autowired
    private OutboxTaskBatchScheduler batches;

    @Test
    void rollbackRemovesTaskAndEntityLock() {
        UUID entityId = UUID.randomUUID();
        transaction.executeWithoutResult(status -> {
            service.createNewOutboxTask(entityId, new Payload(Type.SINGLE, "rollback"));
            status.setRollbackOnly();
        });

        assertThat(tasks.findAllByEntityId(entityId)).isEmpty();
        assertThat(jdbcTemplate.queryForObject("select count(*) from outbox_task_lock where id = ?", Integer.class, entityId)).isZero();
    }

    @Test
    void schedulerProcessesReadyTaskAndExpiresOverdueTask() {
        OutboxTask ready = create(Type.SINGLE, "send");
        UUID entityId = UUID.randomUUID();
        OutboxTask delayed = service.createNewOutboxTask(entityId, new Payload(Type.SINGLE, "future"), OffsetDateTime.now().plusDays(1));
        OutboxTask expired = service.createNewOutboxTaskWithExpiresAt(entityId, new Payload(Type.SINGLE, "expired"), OffsetDateTime.now().minusDays(1));

        scheduler.scheduledProcess();
        scheduler.recoverTasks();

        assertThat(read(ready).getStatus()).isEqualTo(OutboxTaskStatus.SUCCESS);
        assertThat(read(ready).getData(Payload.class).getMessage()).isEqualTo("send");
        assertThat(read(delayed).getStatus()).isEqualTo(OutboxTaskStatus.NEW);
        assertThat(read(expired).getStatus()).isEqualTo(OutboxTaskStatus.EXPIRED);
        scheduler.refreshMetrics();
        assertThat(service.getMetricsView()).anyMatch(row -> row.getType().equals(Type.SINGLE.name()) && row.getStatus().equals("SUCCESS"));
    }

    @Test
    void claimedEntityCannotBeClaimedAgainUntilFinished() {
        UUID entityId = UUID.randomUUID();
        OutboxTask first = service.createNewOutboxTask(entityId, new Payload(Type.LOCK, "first"));
        assertThat(service.findNewOutboxTasksAndLock(2, Set.of(Type.LOCK))).extracting(OutboxTask::getId).containsExactly(first.getId());
        OutboxTask second = service.createNewOutboxTask(entityId, new Payload(Type.LOCK, "second"));

        assertThat(service.findNewOutboxTasksAndLock(2, Set.of(Type.LOCK))).isEmpty();
        tasks.save(read(first).setStatus(OutboxTaskStatus.SUCCESS));
        assertThat(service.findNewOutboxTasksAndLock(2, Set.of(Type.LOCK))).extracting(OutboxTask::getId).containsExactly(second.getId());
    }

    @Test
    void batchRetriesOnlyFailedTasks() {
        OutboxTask accepted = create(Type.BATCH, "accept");
        OutboxTask rejected = create(Type.BATCH, "retry");

        batches.batchTypeProcess(Type.BATCH);

        assertThat(read(accepted).getStatus()).isEqualTo(OutboxTaskStatus.SUCCESS);
        OutboxTask retry = read(rejected);
        assertThat(retry.getStatus()).isEqualTo(OutboxTaskStatus.NEW);
        assertThat(retry.getAttempts()).isOne();
        assertThat(retry.getStartAfterAt()).isAfter(OffsetDateTime.now());
    }

    private OutboxTask create(Type type, String message) {
        return service.createNewOutboxTask(UUID.randomUUID(), new Payload(type, message));
    }

    private OutboxTask read(OutboxTask task) {
        return tasks.findById(task.getId()).orElseThrow();
    }

    enum Type implements OutboxTaskType {
        SINGLE, BATCH, LOCK;

        @Override
        public boolean isSupportsBatch() {
            return this == BATCH;
        }
    }

    static class Payload extends OutboxTaskData {
        private Type type;
        private String message;

        public Payload() {
        }

        Payload(Type type, String message) {
            this.type = type;
            this.message = message;
        }

        @Override
        public Type getType() {
            return type;
        }

        public String getMessage() {
            return message;
        }

        public void setMessage(String message) {
            this.message = message;
        }
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class Executors {
        @Bean
        OutboxTaskExecutor singleExecutor() {
            return new OutboxTaskExecutor() {
                @Override
                public OutboxTaskType getSupportedType() {
                    return Type.SINGLE;
                }

                @Override
                public boolean process(OutboxTask task) {
                    return task.getData(Payload.class).getMessage().equals("send");
                }
            };
        }

        @Bean
        OutboxTaskExecutor batchExecutor() {
            return new OutboxTaskExecutor() {
                @Override
                public OutboxTaskType getSupportedType() {
                    return Type.BATCH;
                }

                @Override
                public List<OutboxTask> batchProcess(List<OutboxTask> tasks) {
                    return tasks.stream().filter(task -> task.getData(Payload.class).getMessage().equals("accept")).toList();
                }
            };
        }
    }
}
