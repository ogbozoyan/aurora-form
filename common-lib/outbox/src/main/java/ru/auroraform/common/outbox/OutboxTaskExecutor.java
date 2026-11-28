package ru.auroraform.common.outbox;

import org.slf4j.MDC;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface OutboxTaskExecutor {
    OutboxTaskType getSupportedType();

    default boolean process(OutboxTask task) {
        throw new UnsupportedOperationException();
    }

    default List<OutboxTask> batchProcess(List<OutboxTask> tasks) {
        throw new UnsupportedOperationException();
    }

    default boolean processWithMdc(OutboxTask task) {
        Map<String, String> previous = MDC.getCopyOfContextMap();
        try {
            Map<String, String> context = task.getMdcContext();
            if (context != null) {
                MDC.setContextMap(context);
            }
            return process(task);
        } finally {
            if (previous == null) {
                MDC.clear();
            } else {
                MDC.setContextMap(previous);
            }
        }
    }

    default void processForExpired(List<UUID> entityIds) {
    }

    default void postExpiredProcess(int count) {
    }
}
