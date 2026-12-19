package com.sheildai.user.controller;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.sheildai.config.CorsConfig;
import com.sheildai.security.JwtService;
import com.sheildai.security.RateLimitService;
import com.sheildai.security.RestAuthenticationEntryPoint;
import com.sheildai.security.SecurityConfig;
import com.sheildai.user.dto.UserResponse;
import com.sheildai.user.service.AuthService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AuthController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtService.class,
        RestAuthenticationEntryPoint.class
})
@ActiveProfiles("test")
class AuthControllerWebMvcTest {

    private static final String TEST_CSRF_TOKEN = "test-xsrf-token";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private RateLimitService rateLimitService;

    @Test
    void csrfEndpointShouldIssueXsrfCookie() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false));
    }

    @Test
    void registerShouldValidatePayloadAndReturn201() throws Exception {
        when(rateLimitService.tryConsumeIpRequest(any())).thenReturn(true);
        when(authService.register(any())).thenReturn(
                new UserResponse(1L, "Ananya Sharma", "+91 98765 43210", "ananya@sheild.ai", false)
        );

        String body = """
                {
                  "name": "Ananya Sharma",
                  "phone": "+91 98765 43210",
                  "email": "ananya@sheild.ai",
                  "password": "Password@123"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .cookie(new Cookie("XSRF-TOKEN", TEST_CSRF_TOKEN))
                        .header("X-XSRF-TOKEN", TEST_CSRF_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.emailVerified").value(false));
    }

    @Test
    void registerShouldRejectInvalidPayloadWith400() throws Exception {
        when(rateLimitService.tryConsumeIpRequest(any())).thenReturn(true);

        mockMvc.perform(post("/api/auth/register")
                        .cookie(new Cookie("XSRF-TOKEN", TEST_CSRF_TOKEN))
                        .header("X-XSRF-TOKEN", TEST_CSRF_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"phone\":\"\",\"email\":\"bad\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void verifyOtpShouldSetHttpOnlyJwtCookie() throws Exception {
        when(rateLimitService.tryConsumeIpRequest(any())).thenReturn(true);
        when(authService.verifyRegistrationOtp(any())).thenReturn(
                new AuthService.AuthResult(
                        new UserResponse(1L, "Ananya Sharma", "+91 98765 43210", "ananya@sheild.ai", true),
                        "sample.jwt.token"
                )
        );

        String body = """
                {
                  "email": "ananya@sheild.ai",
                  "code": "123456"
                }
                """;

        mockMvc.perform(post("/api/auth/otp/verify")
                        .cookie(new Cookie("XSRF-TOKEN", TEST_CSRF_TOKEN))
                        .header("X-XSRF-TOKEN", TEST_CSRF_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("HttpOnly")))
                .andExpect(jsonPath("$.data.emailVerified").value(true));
    }

    @Test
    void loginShouldReturn429WhenIpRateLimitExceeded() throws Exception {
        when(rateLimitService.tryConsumeIpRequest(any())).thenReturn(false);

        mockMvc.perform(post("/api/auth/login")
                        .cookie(new Cookie("XSRF-TOKEN", TEST_CSRF_TOKEN))
                        .header("X-XSRF-TOKEN", TEST_CSRF_TOKEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ananya@sheild.ai\",\"password\":\"Password@123\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.success").value(false));
    }
}
