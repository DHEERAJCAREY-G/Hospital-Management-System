package com.hospital;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class HospitalIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String loginAndGetToken(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(
                java.util.Map.of("email", email, "password", password));
        String resp = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists())
                .andReturn().getResponse().getContentAsString();
        JsonNode node = objectMapper.readTree(resp);
        return node.get("token").asText();
    }

    @Test
    void seededPublicEndpointsAndRoleSecurityWork() throws Exception {
        mockMvc.perform(get("/api/public/departments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5));

        mockMvc.perform(get("/api/public/doctors"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6));

        // Unauthenticated access blocked
        mockMvc.perform(get("/api/admin/dashboard"))
                .andExpect(status().isForbidden());

        // Patient can access patient portal but NOT admin portal
        String patientToken = loginAndGetToken("patient@mednexus.com", "patient123");
        mockMvc.perform(get("/api/patient/appointments")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].patientName").value("Rohan Verma"));

        mockMvc.perform(get("/api/patient/prescriptions")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].diagnosis").exists());

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isForbidden());

        // Doctor can access doctor portal
        String doctorToken = loginAndGetToken("dr.sharma@mednexus.com", "doctor123");
        mockMvc.perform(get("/api/doctor/leaves/quota")
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.annualLimit").value(15));

        // Admin can access analytics dashboard
        String adminToken = loginAndGetToken("admin@mednexus.com", "admin123");
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDoctors").value(6))
                .andExpect(jsonPath("$.departmentStats.length()").value(5));
    }

    @Test
    void patientRegistrationWorks() throws Exception {
        String payload = """
                {
                  "fullName": "Test Patient",
                  "email": "newpatient@mednexus.com",
                  "password": "password123",
                  "phone": "+1-555-9999",
                  "bloodGroup": "A+"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("PATIENT"))
                .andExpect(jsonPath("$.token").exists());
    }
}
