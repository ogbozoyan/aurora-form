package ru.auroraform.common.outbox;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Data;
import lombok.Setter;
import lombok.experimental.Accessors;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;
import tools.jackson.databind.ObjectMapper;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Entity
@Accessors(chain = true)
@Table(name = "outbox_task")
public class OutboxTask {
    @Setter
    private static ObjectMapper objectMapper;

    @Id
    @Column(name = "id")
    private UUID id = UUID.randomUUID();

    @Column(name = "entity_id")
    private UUID entityId;

    @Column(name = "type")
    private String type;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "data")
    private Map<String, Object> data;
    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private OutboxTaskStatus status = OutboxTaskStatus.NEW;
    @CreationTimestamp
    @Column(name = "created_at", columnDefinition = "TIMESTAMP WITH TIME ZONE NULL", updatable = false)
    private OffsetDateTime createdAt;
    @UpdateTimestamp
    @Column(name = "updated_at", columnDefinition = "TIMESTAMP WITH TIME ZONE NULL")
    private OffsetDateTime updatedAt;
    @Column(name = "start_after_at", columnDefinition = "TIMESTAMP WITH TIME ZONE NULL")
    private OffsetDateTime startAfterAt;
    @Column(name = "expires_at", columnDefinition = "TIMESTAMP WITH TIME ZONE NULL")
    private OffsetDateTime expiresAt;
    private int attempts;
    @Version
    private Long version;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "error_data")
    private OutboxTaskErrorData errorData;

    public OutboxTask setData(OutboxTaskData data) {
        this.data = objectMapper.convertValue(data, Map.class);
        return this;
    }

    public <T extends OutboxTaskData> T getData(Class<T> clazz) {
        return objectMapper.convertValue(data, clazz);
    }

    public Map<String, String> getMdcContext() {
        return (Map<String, String>) data.get(OutboxTaskData.Fields.mdcContext);
    }
}
