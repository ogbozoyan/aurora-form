package ru.auroraform.common.request.context;

import io.micrometer.context.ThreadLocalAccessor;

public class HttpHeadersMicrometerContextAccessor implements ThreadLocalAccessor<HttpHeadersMicrometerContext> {
    public static final String KEY = "HttpHeadersMicrometerContext";

    @Override
    public String key() {
        return KEY;
    }

    @Override
    public HttpHeadersMicrometerContext getValue() {
        HttpHeadersMicrometerContext context = HttpHeadersContext.getMicrometerContext();
        return context.getSingleValueMap() == null && context.getMultiValueMap() == null
            ? null
            : context;
    }

    @Override
    public void setValue(HttpHeadersMicrometerContext value) {
        HttpHeadersContext.init(value.getSingleValueMap(), value.getMultiValueMap());
    }

    @Override
    public void setValue() {
        HttpHeadersContext.clear();
    }
}
