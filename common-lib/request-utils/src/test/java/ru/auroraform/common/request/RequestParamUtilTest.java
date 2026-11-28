package ru.auroraform.common.request;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import ru.auroraform.common.request.context.HttpHeadersContext;
import ru.auroraform.common.request.exception.BadRequestException;
import ru.auroraform.common.request.exception.RequestValidationException;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RequestParamUtilTest {
    @AfterEach
    void clear() {
        HttpHeadersContext.clear();
    }

    @Test
    void headers_shouldReadCurrentContextThroughStaticApi() {
        UUID id = UUID.fromString("00000000-0000-0000-0000-000000000001");
        HttpHeadersContext.init(Map.of("X-User-Id", id.toString(), "X-Request-Id", "request-text",
            "X-Application-Name", "app", "X-User-Profile", "profile"), null);
        assertEquals(id, RequestParamUtil.USER_ID_HEADER.getOrThrow());
        assertEquals("request-text", RequestParamUtil.REQUEST_ID_STRING_HEADER.getOrThrow());
        assertThrows(IllegalArgumentException.class, () -> RequestParamUtil.REQUEST_ID_HEADER.find());
        assertEquals("app", RequestParamUtil.X_APPLICATION_NAME_HEADER.get());
        assertEquals("profile", RequestParamUtil.getUserProfileHeaderValue().orElseThrow());
        HttpHeadersContext.clear();
        assertNull(RequestParamUtil.USER_ID_HEADER.get());
    }

    @Test
    void surface_shouldParseKnownValueAndKeepValidationContract() {
        HttpHeadersContext.init(Map.of("X-Surface", "WEB_MOBILE"), null);
        assertEquals(Surface.WEB_MOBILE, RequestParamUtil.getSurfaceValueOrThrow());
        RequestValidationException error = assertThrows(RequestValidationException.class, () -> RequestParamUtil.surfaceFromStringOrThrow("invalid"));
        assertEquals("VALIDATION", error.getCode().name());
        assertEquals("PARAM_NOT_VALID", error.getErrors().getFirst().getCode().name());
        assertArrayEquals(new Object[] {"invalid"}, error.getErrors().getFirst().getArgs());
        assertThrows(NullPointerException.class, () -> RequestParamUtil.surfaceFromStringOrThrow(null));
    }

    @Test
    void surface_shouldReturnEmptyOrMissingErrorWithoutHeader() {
        assertTrue(RequestParamUtil.getSurfaceValue().isEmpty());
        BadRequestException error = assertThrows(BadRequestException.class, RequestParamUtil::getSurfaceValueOrThrow);
        assertEquals("MISSING_PARAM", error.getCode().name());
        assertArrayEquals(new Object[] {"X-Surface"}, error.getArguments());
    }

    @Test
    void features_shouldKeepMultipleValues() {
        HttpHeadersContext.init(null, Map.of("X-Features", List.of("a", "a", "b")));
        assertTrue(RequestParamUtil.featureInHeaders("a"));
        assertFalse(RequestParamUtil.noFeatureInHeaders("b"));
        assertTrue(RequestParamUtil.noFeatureInHeaders("c"));
        assertEquals(List.of("a", "a", "b"), RequestParamUtil.getFeaturesInHeaders());
    }

    @Test
    void uuid_shouldWrapValidationOnlyInExplicitParser() {
        assertEquals(UUID.fromString("00000000-0000-0000-0000-000000000001"),
            RequestParamUtil.uuidFromStringOrThrow("00000000-0000-0000-0000-000000000001"));
        RequestValidationException error = assertThrows(RequestValidationException.class, () -> RequestParamUtil.uuidFromStringOrThrow("invalid"));
        assertEquals("VALIDATION", error.getCode().name());
        assertArrayEquals(new Object[] {"invalid"}, error.getErrors().getFirst().getArgs());
    }

    @Test
    void toArray_shouldPreserveOrderDuplicatesAndNullHandling() {
        assertArrayEquals(new String[0], RequestParamUtil.toArray(null));
        assertArrayEquals(new String[0], RequestParamUtil.toArray(List.of()));
        Collection<String> values = List.of("a", "a", "b");
        assertArrayEquals(new String[] {"a", "a", "b"}, RequestParamUtil.toArray(values));
    }
}
