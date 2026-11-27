package ru.auroraform.common.request.context;

import java.util.List;
import java.util.Map;

public record HttpHeadersMicrometerContext(Map<String, String> singleValueMap, Map<String, List<String>> multiValueMap) {
}
