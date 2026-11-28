package ru.auroraform.common.outbox;

public interface OutboxTaskTypeCounter {
    String getType();

    String getStatus();

    Integer getCount();
}
