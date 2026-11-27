package ru.auroraform.common.audit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import ru.auroraform.common.request.RequestParamUtil;
import ru.auroraform.common.request.context.HttpHeadersContext;
import ru.auroraform.testing.BaseTest;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Import(AuditTest.Actions.class)
@TestPropertySource(properties = {
    "audit.enabled=true",
    "spring.liquibase.change-log=classpath:database_changelog.xml"
})
@Sql(statements = "create table if not exists audit_test_entity (id text primary key)", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class AuditTest extends BaseTest {
    private final String entityId = UUID.randomUUID().toString();
    @Autowired
    private Actions actions;
    @Autowired
    private TransactionTemplate transaction;

    @BeforeEach
    void bindRequest() {
        var request = new MockHttpServletRequest("PATCH", "/");
        request.setUserPrincipal(() -> "operator");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
        HttpHeadersContext.init(Map.of(RequestParamUtil.X_CORRELATION_ID_HEADER_NAME, entityId), Map.of());
    }

    @AfterEach
    void clearRequest() {
        RequestContextHolder.resetRequestAttributes();
        HttpHeadersContext.clear();
    }

    @Test
    void crmChangeStoresAuditWithTenantAndActor() {
        actions.crm("agency-a", entityId);

        var row = jdbcTemplate.queryForMap("""
            SELECT id, source, tenant_id, author_id, http_method, entity_type, entity_id, entity_name,
                   request_data->>'name' AS changed_name, created_at
            FROM audit_event WHERE request_id = ?
            """, entityId);
        assertThat(row).containsEntry("source", "CRM").containsEntry("tenant_id", "agency-a")
            .containsEntry("author_id", "operator").containsEntry("http_method", "PATCH")
            .containsEntry("entity_type", "PROPERTY").containsEntry("entity_id", entityId)
            .containsEntry("entity_name", "Listing").containsEntry("changed_name", "Updated");
        assertThat(row.get("id")).isInstanceOf(UUID.class);
        assertThat(row.get("created_at")).isNotNull();
        assertThat(businessRows()).isOne();
    }

    @Test
    void platformChangeStoresBackofficeAudit() {
        actions.platform(entityId);
        assertThat(jdbcTemplate.queryForMap("SELECT source, tenant_id FROM audit_event WHERE request_id = ?", entityId))
            .containsEntry("source", "BACKOFFICE").containsEntry("tenant_id", null);
    }

    @Test
    void missingTenantRollsBackCrmChange() {
        assertThatThrownBy(() -> actions.crm(null, entityId))
            .isInstanceOf(IllegalStateException.class).hasMessageContaining("tenant");
        assertThat(businessRows()).isZero();
        assertThat(auditRows()).isZero();
    }

    @Test
    void rejectedActionSkipsAudit() {
        assertThat(actions.rejected().getStatusCode().value()).isEqualTo(409);
        assertThat(auditRows()).isZero();
    }

    @Test
    void outerRollbackRemovesBothRows() {
        transaction.executeWithoutResult(status -> {
            actions.crm("agency-a", entityId);
            assertThat(auditRows()).isOne();
            status.setRollbackOnly();
        });
        assertThat(businessRows()).isZero();
        assertThat(auditRows()).isZero();
    }

    @Test
    void failedAuditInsertRollsBackBusinessChange() {
        assertThatThrownBy(() -> transaction.executeWithoutResult(status -> {
            jdbcTemplate.execute("ALTER TABLE audit_event ADD CHECK (author_id != 'operator') NOT VALID");
            actions.crm("agency-a", entityId);
        })).isInstanceOf(DataIntegrityViolationException.class);
        assertThat(businessRows()).isZero();
        assertThat(auditRows()).isZero();
    }

    private int auditRows() {
        return jdbcTemplate.queryForObject("SELECT count(*) FROM audit_event WHERE request_id = ?", Integer.class, entityId);
    }

    private int businessRows() {
        return jdbcTemplate.queryForObject("SELECT count(*) FROM audit_test_entity WHERE id = ?", Integer.class, entityId);
    }

    static class Actions {
        private final JdbcTemplate jdbc;

        Actions(JdbcTemplate jdbc) {
            this.jdbc = jdbc;
        }

        @Audit(value = "PROPERTY", source = Audit.Source.CRM, tenantIdPath = "#tenant", entityIdPath = "#result",
            entityNamePath = "'Listing'", requestDataPath = "{'name':'Updated'}")
        public String crm(String tenant, String id) {
            jdbc.update("insert into audit_test_entity (id) values (?)", id);
            return id;
        }

        @Audit(value = "SUBSCRIPTION", entityIdPath = "#result")
        public String platform(String id) {
            return id;
        }

        @Audit(value = "SUBSCRIPTION", entityIdPath = "#result")
        public ResponseEntity<Void> rejected() {
            return ResponseEntity.status(409).build();
        }
    }
}
