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
        var context = HttpHeadersContext.getMicrometerContext();
        return context.singleValueMap() == null && context.multiValueMap() == null
            ? null
            : context;
    }

    @Override
    public void setValue(HttpHeadersMicrometerContext value) {
        HttpHeadersContext.init(value.singleValueMap(), value.multiValueMap());
    }

    @Override
    public void setValue() {
        HttpHeadersContext.clear();
    }
}
