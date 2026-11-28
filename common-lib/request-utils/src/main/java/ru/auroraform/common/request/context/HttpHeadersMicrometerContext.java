package ru.auroraform.common.request.context;

import lombok.Value;
import java.util.List;
import java.util.Map;

@Value
public class HttpHeadersMicrometerContext {
    Map<String, String> singleValueMap;
    Map<String, List<String>> multiValueMap;
}
