package ru.auroraform.infra.in.rest;

import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import ru.auroraform.common.request.RequestParamUtil;
import ru.auroraform.common.request.context.HttpHeadersContext;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RequestHeadersFilterTest {
    @Test
    void exposesHeadersDuringRequestAndClearsThemOnFailure() {
        var request = new MockHttpServletRequest();
        request.addHeader("x-correlation-id", "crm-request-1");
        request.addHeader("X-Choice", "a");
        request.addHeader("X-Choice", "b");

        assertThatThrownBy(() -> new RequestHeadersFilter().doFilter(request, new MockHttpServletResponse(), (req, res) -> {
            assertThat(HttpHeadersContext.get(RequestParamUtil.X_CORRELATION_ID_HEADER_NAME)).isEqualTo("crm-request-1");
            assertThat(HttpHeadersContext.getMultiValue("x-choice")).containsExactly("a", "b");
            throw new ServletException("stop");
        })).isInstanceOf(ServletException.class);

        assertThat(HttpHeadersContext.get(RequestParamUtil.X_CORRELATION_ID_HEADER_NAME)).isNull();
        assertThat(HttpHeadersContext.getMultiValue("X-Choice")).isEmpty();
    }
}
