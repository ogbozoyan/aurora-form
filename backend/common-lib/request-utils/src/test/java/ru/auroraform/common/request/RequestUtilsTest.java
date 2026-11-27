package ru.auroraform.common.request;

import io.micrometer.context.ContextRegistry;
import io.micrometer.context.ContextSnapshotFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import ru.auroraform.common.request.context.HttpHeadersContext;
import ru.auroraform.common.request.context.HttpHeadersMicrometerContextAccessor;
import ru.auroraform.common.request.exception.BadRequestException;
import ru.auroraform.common.request.headers.HeaderErrorCode;
import ru.auroraform.common.request.headers.StringHeaderProvider;
import ru.auroraform.common.request.headers.UuidHeaderProvider;

import java.net.URLClassLoader;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RequestUtilsTest {
    @AfterEach
    void clear() {
        HttpHeadersContext.clear();
    }

    @Test
    void providers_shouldReadCurrentRequestAndKeepStringRequestId() {
        var id = UUID.fromString("00000000-0000-0000-0000-000000000001");
        HttpHeadersContext.init(Map.of("X-User-Id", id.toString(), "X-Request-Id", "request-text"), null);
        assertEquals(id, new UuidHeaderProvider("X-User-Id").getOrThrow());
        assertEquals("request-text", new StringHeaderProvider("X-Request-Id").getOrThrow());
        HttpHeadersContext.init(Map.of("X-User-Id", "invalid"), null);
        assertThrows(IllegalArgumentException.class, () -> new UuidHeaderProvider("X-User-Id").find());
    }

    @Test
    void providers_shouldPreserveMissingAndBlankSemantics() {
        assertNull(new UuidHeaderProvider("missing").get());
        assertTrue(new StringHeaderProvider("missing").find().isEmpty());
        var error = assertThrows(BadRequestException.class, () -> new UuidHeaderProvider("missing").getOrThrow());
        assertEquals("MISSING_PARAM", error.getCode().name());
        assertArrayEquals(new Object[] {"missing"}, error.getArguments());
        HttpHeadersContext.init(Map.of("blank", ""), null);
        assertEquals("", new StringHeaderProvider("blank").getOrThrow());
    }

    @Test
    void missing_shouldAllowServiceSpecificErrorNames() {
        var feed = new UuidHeaderProvider("header", HeaderErrorCode.MISSING_HEADER);
        var admin = new StringHeaderProvider("header", HeaderErrorCode.MISSING_REQUEST_PARAM);
        assertEquals("MISSING_HEADER", assertThrows(BadRequestException.class, feed::getOrThrow).getCode().name());
        assertEquals("MISSING_REQUEST_PARAM", assertThrows(BadRequestException.class, admin::getOrThrow).getCode().name());
    }

    @Test
    void snapshot_shouldRestoreOuterScope() {
        var registry = new ContextRegistry().registerThreadLocalAccessor(new HttpHeadersMicrometerContextAccessor());
        var factory = ContextSnapshotFactory.builder().contextRegistry(registry).build();
        HttpHeadersContext.init(Map.of("name", "captured"), null);
        var snapshot = factory.captureAll();
        HttpHeadersContext.init(Map.of("name", "outer"), null);
        try (var scope = snapshot.setThreadLocals()) {
            assertEquals("captured", HttpHeadersContext.get("name"));
        }
        assertEquals("outer", HttpHeadersContext.get("name"));
    }

    @Test
    void snapshot_shouldCleanWorkerResponseHeadersWhenScopeCloses() throws Exception {
        var registry = new ContextRegistry().registerThreadLocalAccessor(new HttpHeadersMicrometerContextAccessor());
        HttpHeadersContext.init(Map.of("name", "request"), null);
        var snapshot = ContextSnapshotFactory.builder().contextRegistry(registry).build().captureAll();
        try (var executor = Executors.newSingleThreadExecutor()) {
            executor.submit(() -> {
                try (var scope = snapshot.setThreadLocals()) {
                    HttpHeadersContext.setResponseHeader("response", "worker");
                }
                assertNull(HttpHeadersContext.getResponseHeaders());
                assertNull(HttpHeadersContext.get("name"));
            }).get();
        }
    }

    @Test
    void context_shouldLoadWithoutOptionalMicrometerDependency() throws Exception {
        var location = HttpHeadersContext.class.getProtectionDomain().getCodeSource().getLocation();
        try (var loader = new URLClassLoader(new java.net.URL[] {location}, ClassLoader.getPlatformClassLoader())) {
            var type = Class.forName("ru.auroraform.common.request.context.HttpHeadersContext", true, loader);
            type.getMethod("init", Map.class, Map.class).invoke(null, Map.of("name", "value"), null);
            assertEquals("value", type.getMethod("get", String.class).invoke(null, "name"));
            type.getMethod("clear").invoke(null);
        }
    }

    @Test
    void clear_shouldRemoveResponseHeadersBeforeNextRequest() {
        HttpHeadersContext.init(Map.of("name", "first"), Map.of("list", List.of("a", "b")));
        HttpHeadersContext.setResponseHeader("response", "first");
        assertEquals(List.of("a", "b"), HttpHeadersContext.getMultiValue("list"));
        HttpHeadersContext.clear();
        assertNull(HttpHeadersContext.get("name"));
        assertTrue(HttpHeadersContext.getMultiValue("list").isEmpty());
        assertNull(HttpHeadersContext.getResponseHeaders());
        HttpHeadersContext.init(null, null);
        assertNull(HttpHeadersContext.get("name"));
    }

    @Test
    void accessor_shouldTransferRequestWithoutResponseAndIsolateWorker() throws Exception {
        var accessor = new HttpHeadersMicrometerContextAccessor();
        HttpHeadersContext.init(Map.of("name", "parent"), Map.of("list", List.of("a")));
        HttpHeadersContext.setResponseHeader("response", "parent");
        var snapshot = accessor.getValue();
        try (var executor = Executors.newSingleThreadExecutor()) {
            executor.submit(() -> {
                assertNull(HttpHeadersContext.get("name"));
                accessor.setValue(snapshot);
                try {
                    assertEquals("parent", HttpHeadersContext.get("name"));
                    assertEquals(List.of("a"), HttpHeadersContext.getMultiValue("list"));
                    assertNull(HttpHeadersContext.getResponseHeaders());
                } finally {
                    accessor.setValue();
                }
            }).get();
            assertNull(executor.submit(() -> HttpHeadersContext.get("name")).get());
        }
        assertEquals("parent", HttpHeadersContext.get("name"));
        assertEquals("parent", HttpHeadersContext.getResponseHeaders().get("response"));
    }
}
