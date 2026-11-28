package ru.auroraform.infra.in.rest;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import ru.auroraform.common.request.context.HttpHeadersContext;

import java.io.IOException;
import java.util.Collections;
import java.util.List;
import java.util.TreeMap;

@Component
public class RequestHeadersFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws ServletException, IOException {
        var single = new TreeMap<String, String>(String.CASE_INSENSITIVE_ORDER);
        var multi = new TreeMap<String, List<String>>(String.CASE_INSENSITIVE_ORDER);
        var names = request.getHeaderNames();
        while (names != null && names.hasMoreElements()) {
            String name = names.nextElement();
            single.put(name, request.getHeader(name));
            multi.put(name, List.copyOf(Collections.list(request.getHeaders(name))));
        }
        HttpHeadersContext.init(Collections.unmodifiableMap(single), Collections.unmodifiableMap(multi));
        try {
            chain.doFilter(request, response);
        } finally {
            HttpHeadersContext.clear();
        }
    }

    @Override
    protected boolean shouldNotFilterAsyncDispatch() {
        return false;
    }
}
