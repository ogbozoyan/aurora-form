package ru.auroraform.settings.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import ru.auroraform.testing.BaseTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static ru.auroraform.contract.backoffice.backoffie.BackofficeSettingsApi.V0;
import static ru.auroraform.contract.backoffice.backoffie.BackofficeSettingsApi.V1;

@Transactional
@TestPropertySource(properties = "audit.enabled=true")
class BackofficeSettingsTest extends BaseTest {
    private static final RequestPostProcessor ADMIN = request -> {
        request.setUserPrincipal(() -> "operator");
        request.addUserRole("PLATFORM_ADMIN");
        return request;
    };

    @Autowired private WebApplicationContext context;
    private MockMvc mvc;

    @BeforeEach
    void connect() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void onlyPlatformAdminsCanReadOrChangeSettings() throws Exception {
        mvc.perform(get(V0)).andExpect(status().isUnauthorized());
        mvc.perform(put(V1 + "/CORE").principal(() -> "agency-owner").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":7}")).andExpect(status().isForbidden());
        mvc.perform(get(V0).with(ADMIN)).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].key").value("CORE"));
        mvc.perform(get(V0 + "/CORE").with(ADMIN)).andExpect(status().isOk()).andExpect(header().string("ETag", "\"1\""))
            .andExpect(jsonPath("$.data.pageSize").value(20));
        mvc.perform(get(V0 + "/CORE/schema").with(ADMIN)).andExpect(status().isOk())
            .andExpect(jsonPath("$.properties.pageSize.minimum").value(1));
    }

    @Test
    void updatesAndRevertsCreateNewVersionsWithAudit() throws Exception {
        mvc.perform(put(V1 + "/CORE").with(ADMIN).header("If-Match", "W/\"1\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":30}")).andExpect(status().isOk()).andExpect(header().string("ETag", "\"2\""));
        mvc.perform(put(V1 + "/CORE").with(ADMIN).header("If-Match", "\"2\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":40}")).andExpect(status().isOk()).andExpect(header().string("ETag", "\"3\""));
        mvc.perform(post(V0 + "/CORE/revert").with(ADMIN)).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(4));
        mvc.perform(get(V0 + "/CORE").with(ADMIN)).andExpect(jsonPath("$.data.pageSize").value(30));
        mvc.perform(post(V0 + "/CORE/revert").param("version", "3").with(ADMIN)).andExpect(status().isOk())
            .andExpect(jsonPath("$.version").value(5));
        mvc.perform(get(V0 + "/CORE").with(ADMIN)).andExpect(jsonPath("$.data.pageSize").value(40));
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM audit_event WHERE entity_id = 'CORE' AND author_id = 'operator'",
            Integer.class)).isEqualTo(4);
    }

    @Test
    void rejectedWritesDoNotCreateVersions() throws Exception {
        mvc.perform(put(V1 + "/CORE").with(ADMIN).contentType(MediaType.APPLICATION_JSON).content("{\"pageSize\":30}"))
            .andExpect(status().isBadRequest());
        mvc.perform(put(V1 + "/CORE").with(ADMIN).header("If-Match", "\"99\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":30}")).andExpect(status().isConflict());
        mvc.perform(put(V1 + "/CORE").with(ADMIN).header("If-Match", "\"1\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":0}")).andExpect(status().isBadRequest());
        mvc.perform(put(V1 + "/CORE").with(ADMIN).header("If-Match", "\"1\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":\"30\"}")).andExpect(status().isBadRequest());
        mvc.perform(post(V0 + "/CORE/revert").with(ADMIN).param("version", "1")).andExpect(status().isConflict());
        mvc.perform(post(V0 + "/CORE/revert").with(ADMIN).param("version", "99")).andExpect(status().isNotFound());
        mvc.perform(get(V0 + "/CORE").with(ADMIN)).andExpect(header().string("ETag", "\"1\""));
    }
}
