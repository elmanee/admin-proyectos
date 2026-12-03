package com.mx.cbtis.gestor.observability;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

@Component
public class TelemetryFilter extends OncePerRequestFilter {
    private static final Logger LOG = LoggerFactory.getLogger(TelemetryFilter.class);
    private final String token;

    public TelemetryFilter(@Value("${observability.token:}") String token) {
        this.token = token;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {
        String uri = request.getRequestURI();
        if (uri.startsWith("/actuator") && (!uri.equals("/actuator/prometheus")
                || !request.getMethod().equals("GET") || token.isBlank()
                || !MessageDigest.isEqual(("Bearer " + token).getBytes(StandardCharsets.UTF_8),
                    Objects.toString(request.getHeader("Authorization"), "").getBytes(StandardCharsets.UTF_8)))) {
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        long started = System.nanoTime();
        boolean failed = false;
        try {
            chain.doFilter(request, response);
        } catch (ServletException | IOException | RuntimeException exception) {
            failed = true;
            throw exception;
        } finally {
            if (!uri.equals("/healthz") && !uri.startsWith("/actuator")) {
                int status = failed ? 500 : response.getStatus();
                String route = Objects.toString(request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE), "unmapped");
                LOG.atLevel(status >= 500 ? org.slf4j.event.Level.ERROR : org.slf4j.event.Level.INFO)
                    .log("http_request method={} route={} status={} duration_ms={}",
                        request.getMethod(), route, status, (System.nanoTime() - started) / 1_000_000);
            }
        }
    }
}
