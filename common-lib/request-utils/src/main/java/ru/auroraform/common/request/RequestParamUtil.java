package ru.auroraform.common.request;

import ru.auroraform.common.request.context.HttpHeadersContext;
import ru.auroraform.common.request.exception.BadRequestException;
import ru.auroraform.common.request.exception.RequestValidationException;
import ru.auroraform.common.request.headers.HeaderErrorCode;
import ru.auroraform.common.request.headers.StringHeaderProvider;
import ru.auroraform.common.request.headers.UuidHeaderProvider;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public final class RequestParamUtil {
    public static final String CLIENT_ID_HEADER_NAME = "X-Client-Id";
    public static final String DEVICE_ID_HEADER_NAME = "X-Device-Id";
    public static final String FEATURES_HEADER_NAME = "X-Features";
    public static final String GROUP_ID_HEADER_NAME = "X-Group-Id";
    public static final String PROJECT_ID_HEADER_NAME = "X-Project-Id";
    public static final String REQUEST_ID_HEADER_NAME = "X-Request-Id";
    public static final String USER_AGENT_HEADER_NAME = "User-Agent";
    public static final String USER_EXTERNAL_ID_HEADER_NAME = "X-User-External-Id";
    public static final String USER_ID_HEADER_NAME = "X-User-Id";
    public static final String X_APPLICATION_NAME = "X-Application-Name";
    public static final String X_APPLICATION_NAME_HEADER_NAME = X_APPLICATION_NAME;
    public static final String X_APPLICATION_VERSION_HEADER_NAME = "X-Application-Version";
    public static final String X_CORRELATION_ID_HEADER_NAME = "X-Correlation-Id";
    public static final String X_COUNTRY_CODE_HEADER_NAME = "X-Country-Code";
    public static final String X_BOT_ID_HEADER_NAME = "X-Bot-Id";
    public static final String X_CHAT_ID_HEADER_NAME = "X-Chat-Id";
    public static final String X_EXTERNAL_SCENARIO_ID = "X-External-Scenario-Id";
    public static final String X_EXTERNAL_SESSION_ID_HEADER_NAME = "X-External-Session-Id";
    public static final String X_SURFACE_NAME_HEADER_NAME = "X-Surface-Name";
    public static final String X_DEVICE_ID_HEADER_NAME = DEVICE_ID_HEADER_NAME;
    public static final String X_JWT_VALID_HEADER_NAME = "X-JWT-Valid";
    public static final String X_SESSION_ARCHIVED_REASON_HEADER_NAME = "X-Session-Archived-Reason";
    public static final String X_SESSION_ID = "X-Session-Id";
    public static final String X_SESSION_ID_HEADER_NAME = X_SESSION_ID;
    public static final String X_SESSION_STATUS_HEADER_NAME = "X-Session-Status";
    public static final String X_SURFACE_HEADER_NAME = "X-Surface";
    public static final String X_USER_BLOCKED_SINCE = "X-User-Blocked-Since";
    public static final String X_USER_BLOCKED_UNTIL = "X-User-Blocked-Until";
    public static final String X_USER_DATETIME = "X-User-Datetime";
    public static final UuidHeaderProvider DEVICE_ID_HEADER = new UuidHeaderProvider(DEVICE_ID_HEADER_NAME);
    public static final UuidHeaderProvider EXTERNAL_SCENARIO_ID_HEADER = new UuidHeaderProvider(X_EXTERNAL_SCENARIO_ID);
    public static final UuidHeaderProvider PROJECT_ID_HEADER = new UuidHeaderProvider(PROJECT_ID_HEADER_NAME);
    public static final UuidHeaderProvider REQUEST_ID_HEADER = new UuidHeaderProvider(REQUEST_ID_HEADER_NAME);
    public static final UuidHeaderProvider SESSION_ID_HEADER = new UuidHeaderProvider(X_SESSION_ID);
    public static final UuidHeaderProvider SOURCE_USER_ID_HEADER = new UuidHeaderProvider("X-Source-User-Id");
    public static final UuidHeaderProvider USER_ID_HEADER = new UuidHeaderProvider(USER_ID_HEADER_NAME);
    public static final UuidHeaderProvider X_CORRELATION_ID_HEADER = new UuidHeaderProvider(X_CORRELATION_ID_HEADER_NAME);
    public static final UuidHeaderProvider X_EXTERNAL_SCENARIO_ID_HEADER = new UuidHeaderProvider(X_EXTERNAL_SCENARIO_ID);
    public static final UuidHeaderProvider X_DEVICE_ID_HEADER = new UuidHeaderProvider(X_DEVICE_ID_HEADER_NAME);
    public static final UuidHeaderProvider X_THREAD_ID_HEADER = new UuidHeaderProvider("X-Thread-Id");
    public static final StringHeaderProvider GROUP_ID_HEADER = new StringHeaderProvider(GROUP_ID_HEADER_NAME);
    public static final StringHeaderProvider IP_ADDRESS_HEADER = new StringHeaderProvider("X-Forwarded-For");
    public static final StringHeaderProvider REQUEST_ID_STRING_HEADER = new StringHeaderProvider(REQUEST_ID_HEADER_NAME);
    public static final StringHeaderProvider USER_AGENT_HEADER = new StringHeaderProvider(USER_AGENT_HEADER_NAME);
    public static final StringHeaderProvider USER_EXTERNAL_ID_HEADER = new StringHeaderProvider(USER_EXTERNAL_ID_HEADER_NAME);
    public static final StringHeaderProvider X_APPLICATION_NAME_HEADER = new StringHeaderProvider(X_APPLICATION_NAME_HEADER_NAME);
    public static final StringHeaderProvider X_APPLICATION_VERSION_HEADER = new StringHeaderProvider(X_APPLICATION_VERSION_HEADER_NAME);
    public static final StringHeaderProvider X_AUTH_SESSION = new StringHeaderProvider("X-Auth-Session");
    public static final StringHeaderProvider X_CHANNEL_ID_HEADER = new StringHeaderProvider("X-Channel-Id");
    public static final StringHeaderProvider X_CLIENT_ID = new StringHeaderProvider(CLIENT_ID_HEADER_NAME);
    public static final StringHeaderProvider X_COUNTRY_CODE_HEADER = new StringHeaderProvider(X_COUNTRY_CODE_HEADER_NAME);
    public static final StringHeaderProvider X_BOT_ID_HEADER = new StringHeaderProvider(X_BOT_ID_HEADER_NAME);
    public static final StringHeaderProvider X_CHAT_ID_HEADER = new StringHeaderProvider(X_CHAT_ID_HEADER_NAME);
    public static final StringHeaderProvider X_EXTERNAL_SESSION_ID_HEADER = new StringHeaderProvider(X_EXTERNAL_SESSION_ID_HEADER_NAME);
    public static final StringHeaderProvider X_SURFACE_NAME_HEADER = new StringHeaderProvider(X_SURFACE_NAME_HEADER_NAME);
    public static final StringHeaderProvider X_USER_FEATURES_HEADER = new StringHeaderProvider("X-User-Features");
    public static final StringHeaderProvider X_USER_PROFILE_HEADER = new StringHeaderProvider("X-User-Profile");
    public static final StringHeaderProvider X_IDEMPOTENCY_KEY_HEADER = new StringHeaderProvider("X-Idempotency-Key");
    public static final StringHeaderProvider X_JWT_VALID_HEADER = new StringHeaderProvider(X_JWT_VALID_HEADER_NAME);
    public static final StringHeaderProvider X_REAL_IP_HEADER = new StringHeaderProvider("X-Real-Ip");
    public static final StringHeaderProvider X_USER_ID_HEADER = new StringHeaderProvider(USER_ID_HEADER_NAME);
    public static final StringHeaderProvider X_SURFACE_HEADER = new StringHeaderProvider(X_SURFACE_HEADER_NAME);
    public static final StringHeaderProvider X_SURFACE_ID_HEADER = new StringHeaderProvider("X-Surface-Id");
    public static final StringHeaderProvider X_USER_GEO_HEADER = new StringHeaderProvider("X-User-Geo");
    public static final StringHeaderProvider X_USER_TIMEZONE = new StringHeaderProvider("X-User-Timezone");

    private RequestParamUtil() {
    }

    public static Optional<Surface> getSurfaceValue() {
        return X_SURFACE_HEADER.find().map(RequestParamUtil::surfaceFromStringOrThrow);
    }

    public static Surface getSurfaceValueOrThrow() {
        return getSurfaceValue().orElseThrow(() -> new BadRequestException(HeaderErrorCode.MISSING_PARAM, X_SURFACE_HEADER_NAME));
    }

    public static Surface surfaceFromStringOrThrow(String value) {
        try {
            return Surface.valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new RequestValidationException(HeaderErrorCode.VALIDATION, HeaderErrorCode.PARAM_NOT_VALID, value);
        }
    }

    public static UUID uuidFromStringOrThrow(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException ex) {
            throw new RequestValidationException(HeaderErrorCode.VALIDATION, HeaderErrorCode.PARAM_NOT_VALID, value);
        }
    }

    public static Optional<String> getUserProfileHeaderValue() {
        return X_USER_PROFILE_HEADER.find();
    }

    public static List<String> getFeaturesInHeaders() {
        return HttpHeadersContext.getMultiValue(FEATURES_HEADER_NAME);
    }

    public static boolean featureInHeaders(String featureValue) {
        return getFeaturesInHeaders().contains(featureValue);
    }

    public static boolean noFeatureInHeaders(String featureValue) {
        return !featureInHeaders(featureValue);
    }

    public static String[] toArray(List<String> values) {
        return toArray((Collection<String>) values);
    }

    public static String[] toArray(Collection<String> values) {
        return values == null
            ? new String[0]
            : values.toArray(new String[0]);
    }
}
