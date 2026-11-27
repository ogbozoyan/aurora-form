package ru.auroraform.common.audit;

import tools.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

public record AuditEvent(UUID id, Audit.Source source, String tenantId, String authorId, String type,
                         String entityType, String changedEntityId, String entityName, JsonNode changeRequestData,
                         String requestId, Instant createdAt) {
}
