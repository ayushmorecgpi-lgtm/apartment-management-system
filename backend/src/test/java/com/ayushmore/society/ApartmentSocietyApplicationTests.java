package com.ayushmore.society;

import static org.hamcrest.Matchers.is;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:societysync_test;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
class ApartmentSocietyApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void contextLoads() {
    }

    @Test
    void publicApiSupportsSocietyWorkflowsWithoutLogin() throws Exception {
        mockMvc.perform(get("/api/records/residents"))
                .andExpect(status().isOk());
        mockMvc.perform(options("/api/records/residents")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));

        mockMvc.perform(post("/api/records/buildings-flats")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"flat":"A-101","building":"Building A","floor":"1",
                        "type":"2 BHK","owner":"Resident One","status":"Occupied"}
                        """))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/records/buildings-flats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].flat", is("A-101")));

        mockMvc.perform(post("/api/records/maintenance-bills")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"flat":"A-101","resident":"Resident One","month":"2026-12",
                        "amount":"2000","dueDate":"2026-12-10","status":"Pending"}
                        """))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/records/payments")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"resident":"Resident One","flat":"A-101","amount":"2000",
                        "date":"2026-12-08","method":"UPI","reference":"test-ref"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.billId").exists());
        mockMvc.perform(get("/api/records/maintenance-bills"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status", is("Paid")));

        mockMvc.perform(post("/api/records/notices")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Water maintenance\",\"category\":\"Maintenance\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/records/notices"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title", is("Water maintenance")));

        String complaintId = jsonValue(mockMvc.perform(post("/api/records/complaints")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"title":"Leaking tap","flat":"A-101","category":"Plumbing",
                        "assignedTo":"Maintenance Worker","priority":"High","status":"Pending"}
                        """))
                .andExpect(status().isOk())
                .andReturn(), "$.id");
        mockMvc.perform(put("/api/records/complaints/" + complaintId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"In Progress\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("In Progress")));
        mockMvc.perform(put("/api/records/complaints/" + complaintId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"Resolved\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("Resolved")));
        mockMvc.perform(put("/api/records/complaints/" + complaintId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"Verified\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("Verified")));

        String visitorId = jsonValue(mockMvc.perform(post("/api/records/visitors")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Guest","flat":"A-101","purpose":"Visit",
                        "entry":"2026-12-08T10:00","status":"Inside"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("Inside")))
                .andReturn(), "$.id");
        mockMvc.perform(put("/api/records/visitors/" + visitorId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"Exited\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("Exited")))
                .andExpect(jsonPath("$.exit").exists());

        mockMvc.perform(get("/api/reports/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.complaints", is(1)));
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"resident@example.com\",\"password\":\"unused\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isNotFound());
    }

    private static String jsonValue(MvcResult result, String expression) throws Exception {
        return com.jayway.jsonpath.JsonPath.read(result.getResponse().getContentAsString(), expression)
                .toString();
    }
}
