package ru.auroraform.common.outbox;

import java.util.UUID;

public interface UpdatedExpiredOutboxTaskView {
    UUID getEntityId();

    String getType();
}
