package com.mx.cbtis.gestor.observability;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.actuate.observability.AutoConfigureObservability;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "observability.token=test-only-telemetry-token")
@AutoConfigureMockMvc
@AutoConfigureObservability
@ActiveProfiles("test")
class MetricsEndpointTest {
    @Autowired MockMvc mvc;

    @Test void authorizedCollectorGetsRealJvmAndHttpMetrics() throws Exception {
        mvc.perform(get("/healthz")).andExpect(status().isOk());
        mvc.perform(get("/actuator/prometheus").header("Authorization", "Bearer test-only-telemetry-token"))
            .andExpect(status().isOk())
            .andExpect(content().string(containsString("jvm_memory_used_bytes")))
            .andExpect(content().string(containsString("process_cpu_usage")))
            .andExpect(content().string(containsString("http_server_requests_seconds_count")));
    }

    @Test void secretsAndMetricsStayClosedToPublicRequests() throws Exception {
        mvc.perform(get("/actuator/prometheus")).andExpect(status().isNotFound());
        mvc.perform(get("/actuator/prometheus").header("Authorization", "Bearer wrong"))
            .andExpect(status().isNotFound());
        mvc.perform(get("/actuator/env").header("Authorization", "Bearer test-only-telemetry-token"))
            .andExpect(status().isNotFound());
    }
}
