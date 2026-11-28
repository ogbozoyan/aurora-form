package ru.auroraform.common.request.context;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class HttpHeadersContext {
    private static final ThreadLocal<Map<String, String>> SINGLE = new ThreadLocal<>();
    private static final ThreadLocal<Map<String, List<String>>> MULTI = new ThreadLocal<>();
    private static final ThreadLocal<Map<String, String>> RESPONSE = new ThreadLocal<>();

    private HttpHeadersContext() {
    }

    public static void init(Map<String, String> singleValueMap, Map<String, List<String>> multiValueMap) {
        SINGLE.set(singleValueMap);
        MULTI.set(multiValueMap);
    }

    public static String get(String key) {
        return SINGLE.get() == null
            ? null
            : SINGLE.get().get(key);
    }

    public static List<String> getMultiValue(String key) {
        return MULTI.get() == null
            ? Collections.emptyList()
            : MULTI.get().getOrDefault(key, Collections.emptyList());
    }

    public static void setResponseHeader(String headerName, String headerValue) {
        if (RESPONSE.get() == null) {
            RESPONSE.set(new HashMap<>());
        }
        RESPONSE.get().put(headerName, headerValue);
    }

    public static Map<String, String> getResponseHeaders() {
        return RESPONSE.get();
    }

    public static HttpHeadersMicrometerContext getMicrometerContext() {
        return new HttpHeadersMicrometerContext(SINGLE.get(), MULTI.get());
    }

    public static void clear() {
        SINGLE.remove();
        MULTI.remove();
        RESPONSE.remove();
    }
}
