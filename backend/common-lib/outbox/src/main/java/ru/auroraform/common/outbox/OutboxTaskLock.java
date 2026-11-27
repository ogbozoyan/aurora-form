package ru.auroraform.common.outbox;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

import java.util.UUID;

@Data
@Entity
@Table(name = "outbox_task_lock")
public class OutboxTaskLock {
    @Id
    @Column(name = "id")
    private UUID id;
}
