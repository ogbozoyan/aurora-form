package ru.auroraform.common.outbox;

public enum OutboxTaskStatus {
    NEW, SKIPPED, IN_PROGRESS, SUCCESS, ERROR, EXPIRED, WAITING
}
