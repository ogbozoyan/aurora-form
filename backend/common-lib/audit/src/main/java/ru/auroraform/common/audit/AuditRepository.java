package ru.auroraform.common.audit;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;

@Repository
@RequiredArgsConstructor
class AuditRepository {
    private final JdbcTemplate jdbc;

    void save(AuditEvent event) {
        jdbc.update("""
                INSERT INTO audit_event (
                    id, source, tenant_id, author_id, http_method, entity_type, entity_id,
                    entity_name, request_data, request_id, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS jsonb), ?, ?)
                """,
            event.id(), event.source().name(), event.tenantId(), event.authorId(), event.type(),
            event.entityType(), event.changedEntityId(), event.entityName(), event.changeRequestData().toString(),
            event.requestId(), Timestamp.from(event.createdAt()));
    }
}
