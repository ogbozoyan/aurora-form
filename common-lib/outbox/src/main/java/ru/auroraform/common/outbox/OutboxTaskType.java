package ru.auroraform.common.outbox;

public interface OutboxTaskType {
    String name();

    boolean isSupportsBatch();
}
