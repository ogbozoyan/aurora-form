package ru.auroraform.settings.controller;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpHandlers;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import ru.auroraform.testing.BaseTest;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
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
    private static final String ISSUER = "https://id.example.test/realms/aurora";
    private static final String API = "aurora-backoffice";
    private static RSAKey signingKey;
    private static HttpServer jwks;

    @Autowired
    private WebApplicationContext context;
    @Autowired
    private FilterChainProxy security;
    private MockMvc mvc;
    private RequestPostProcessor admin;

    @DynamicPropertySource
    static void signingKeys(DynamicPropertyRegistry registry) throws IOException, JOSEException {
        signingKey = new RSAKeyGenerator(2048).keyID("test").generate();
        jwks = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0, "/certs", HttpHandlers.of(200,
            Headers.of("Content-Type", "application/json"), new JWKSet(signingKey.toPublicJWK()).toString()));
        jwks.start();
        registry.add("spring.security.oauth2.resourceserver.jwt.issuer-uri", () -> ISSUER);
        registry.add("spring.security.oauth2.resourceserver.jwt.jwk-set-uri", () -> "http://127.0.0.1:" + jwks.getAddress().getPort() + "/certs");
    }

    @AfterAll
    static void closeKeys() {
        jwks.stop(0);
    }

    private static JWTClaimsSet.Builder claimsForAdminOf(String client) {
        return new JWTClaimsSet.Builder().subject("operator").issuer(ISSUER).audience(API)
            .expirationTime(Date.from(Instant.now().plusSeconds(300)))
            .claim("resource_access", Map.of(client, Map.of("roles", List.of("PLATFORM_ADMIN"))));
    }

    private static RequestPostProcessor bearer(JWTClaimsSet.Builder claims) throws JOSEException {
        SignedJWT jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(signingKey.getKeyID()).build(), claims.build());
        jwt.sign(new RSASSASigner(signingKey));
        return request -> {
            request.addHeader(AUTHORIZATION, "Bearer " + jwt.serialize());
            return request;
        };
    }

    @BeforeEach
    void connect() throws JOSEException {
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        admin = bearer(claimsForAdminOf(API));
    }

    @Test
    void rejectsTokensWithWrongIssuerAudienceOrExpiry() throws Exception {
        Date expired = Date.from(Instant.now().minusSeconds(300));
        mvc.perform(get(V0).with(bearer(claimsForAdminOf(API).issuer(ISSUER + "-other")))).andExpect(status().isUnauthorized());
        mvc.perform(get(V0).with(bearer(claimsForAdminOf(API).audience("aurora-backoffice-web")))).andExpect(status().isUnauthorized());
        mvc.perform(get(V0).with(bearer(claimsForAdminOf(API).expirationTime(expired)))).andExpect(status().isUnauthorized());
    }

    @Test
    void onlyPlatformAdminsCanReadOrChangeSettings() throws Exception {
        mvc.perform(get(V0)).andExpect(status().isUnauthorized());
        mvc.perform(put(V1 + "/CORE").with(bearer(claimsForAdminOf("crm")))
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":7}")).andExpect(status().isForbidden());
        mvc.perform(get(V0).with(admin)).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].key").value("CORE"));
        mvc.perform(get(V0 + "/CORE").with(admin)).andExpect(status().isOk()).andExpect(header().string("ETag", "\"1\""))
            .andExpect(jsonPath("$.data.pageSize").value(20));
        mvc.perform(get(V0 + "/CORE/schema").with(admin)).andExpect(status().isOk())
            .andExpect(jsonPath("$.properties.pageSize.minimum").value(1));
    }

    @Test
    void updatesAndRevertsCreateNewVersionsWithAudit() throws Exception {
        mvc.perform(put(V1 + "/CORE").with(admin).header("If-Match", "W/\"1\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":30}")).andExpect(status().isOk()).andExpect(header().string("ETag", "\"2\""));
        mvc.perform(put(V1 + "/CORE").with(admin).header("If-Match", "\"2\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":40}")).andExpect(status().isOk()).andExpect(header().string("ETag", "\"3\""));
        mvc.perform(post(V0 + "/CORE/revert").with(admin)).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(4));
        mvc.perform(get(V0 + "/CORE").with(admin)).andExpect(jsonPath("$.data.pageSize").value(30));
        mvc.perform(post(V0 + "/CORE/revert").param("version", "3").with(admin)).andExpect(status().isOk())
            .andExpect(jsonPath("$.version").value(5));
        mvc.perform(get(V0 + "/CORE").with(admin)).andExpect(jsonPath("$.data.pageSize").value(40));
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM audit_event WHERE entity_id = 'CORE' AND author_id = 'operator'",
            Integer.class)).isEqualTo(4);
    }

    @Test
    void rejectedWritesDoNotCreateVersions() throws Exception {
        mvc.perform(put(V1 + "/CORE").with(admin).contentType(MediaType.APPLICATION_JSON).content("{\"pageSize\":30}"))
            .andExpect(status().isBadRequest());
        mvc.perform(put(V1 + "/CORE").with(admin).header("If-Match", "\"99\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":30}")).andExpect(status().isConflict());
        mvc.perform(put(V1 + "/CORE").with(admin).header("If-Match", "\"1\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":0}")).andExpect(status().isBadRequest());
        mvc.perform(put(V1 + "/CORE").with(admin).header("If-Match", "\"1\"").contentType(MediaType.APPLICATION_JSON)
            .content("{\"pageSize\":\"30\"}")).andExpect(status().isBadRequest());
        mvc.perform(post(V0 + "/CORE/revert").with(admin).param("version", "1")).andExpect(status().isConflict());
        mvc.perform(post(V0 + "/CORE/revert").with(admin).param("version", "99")).andExpect(status().isNotFound());
        mvc.perform(get(V0 + "/CORE").with(admin)).andExpect(header().string("ETag", "\"1\""));
    }
}
