package com.mx.cbtis.gestor.observability;

import jakarta.servlet.ServletException;
import java.io.IOException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.servlet.HandlerMapping;
import static org.junit.jupiter.api.Assertions.*;

class TelemetryFilterTest {
    private final String token = "test-only-telemetry-token";

    @Test void metricsRequireTokenAndOnlyAllowReadOnlyPrometheus() throws Exception {
        for (String uri : new String[]{"/actuator/prometheus", "/actuator/env", "/actuator/shutdown", "/actuator"}) {
            var request = new MockHttpServletRequest("GET", uri);
            var response = new MockHttpServletResponse();
            new TelemetryFilter(token).doFilter(request, response, (a,b) -> fail("Unauthorized metrics request reached application"));
            assertEquals(404, response.getStatus());
        }
        for (String secret : new String[]{"", "wrong-token", token}) {
            for (String method : new String[]{"GET", "POST"}) {
                var request = new MockHttpServletRequest(method, "/actuator/prometheus");
                request.addHeader("Authorization", "Bearer " + secret);
                var response = new MockHttpServletResponse();
                boolean allowed = secret.equals(token) && method.equals("GET");
                new TelemetryFilter(token).doFilter(request, response, (a,b) -> response.setStatus(204));
                assertEquals(allowed ? 204 : 404, response.getStatus());
            }
        }
        var request = new MockHttpServletRequest("GET", "/actuator/prometheus");
        request.addHeader("Authorization", "Bearer " + token);
        var response = new MockHttpServletResponse();
        new TelemetryFilter("").doFilter(request, response, (a,b) -> fail("An empty configured token must deny access"));
        assertEquals(404, response.getStatus());
    }

    @Test void normalRequestsAndHealthKeepTheirOriginalResult() throws Exception {
        for (String uri : new String[]{"/healthz", "/login", "/missing"}) {
            for (int status : new int[]{200,404,500}) {
                var request = new MockHttpServletRequest("GET", uri);
                request.setAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE, uri);
                var response = new MockHttpServletResponse();
                new TelemetryFilter(token).doFilter(request, response, (a,b) -> response.setStatus(status));
                assertEquals(status, response.getStatus());
            }
        }
    }

    @Test void exceptionsAreLoggedAndPropagatedWithoutReplacingThem() {
        for (Exception expected : new Exception[]{new ServletException("test"), new IOException("test"), new IllegalStateException("test")}) {
            var request = new MockHttpServletRequest("GET", "/example");
            var response = new MockHttpServletResponse();
            Exception actual = assertThrows(expected.getClass(), () -> new TelemetryFilter(token).doFilter(request, response, (a,b) -> {
                if (expected instanceof ServletException servlet) throw servlet;
                if (expected instanceof IOException io) throw io;
                throw (RuntimeException) expected;
            }));
            assertSame(expected, actual);
        }
    }
}
