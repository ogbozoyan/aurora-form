package ru.auroraform.common.audit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import tools.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "audit_event")
@Getter
@AllArgsConstructor
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuditEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "text")
    private Audit.Source source;
    private String tenantId;
    private String authorId;
    @Column(name = "http_method")
    private String type;
    private String entityType;
    @Column(name = "entity_id")
    private String changedEntityId;
    private String entityName;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "request_data")
    private JsonNode changeRequestData;
    private String requestId;
    private Instant createdAt;

    public AuditEvent(Audit.Source source, String tenantId, String authorId, String type, String entityType,
                      String changedEntityId, String entityName, JsonNode changeRequestData, String requestId, Instant createdAt) {
        this(null, source, tenantId, authorId, type, entityType, changedEntityId, entityName, changeRequestData, requestId, createdAt);
    }
}
