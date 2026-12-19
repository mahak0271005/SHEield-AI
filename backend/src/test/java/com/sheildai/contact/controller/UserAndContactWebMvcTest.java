package com.sheildai.contact.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.sheildai.config.CorsConfig;
import com.sheildai.contact.dto.ContactResponse;
import com.sheildai.contact.service.ContactService;
import com.sheildai.security.AuthenticatedUser;
import com.sheildai.security.JwtService;
import com.sheildai.security.RateLimitService;
import com.sheildai.security.RestAuthenticationEntryPoint;
import com.sheildai.security.SecurityConfig;
import com.sheildai.user.controller.UserController;
import com.sheildai.user.dto.UserResponse;
import com.sheildai.user.service.UserService;
import jakarta.servlet.http.Cookie;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest({UserController.class, ContactController.class})
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtService.class,
        RestAuthenticationEntryPoint.class
})
@ActiveProfiles("test")
class UserAndContactWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private ContactService contactService;

    @MockitoBean
    private RateLimitService rateLimitService;

    @Test
    void protectedEndpointShouldReturn401WithoutJwtCookie() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void authenticatedRequestShouldReturnUserAndContacts() throws Exception {
        String token = jwtService.generateToken(new AuthenticatedUser(1L, "ananya@sheild.ai"));
        Cookie authCookie = new Cookie("sheild_auth_token", token);

        when(userService.getCurrentUser()).thenReturn(
                new UserResponse(1L, "Ananya Sharma", "+91 98765 43210", "ananya@sheild.ai", true)
        );
        when(contactService.listContacts()).thenReturn(
                List.of(new ContactResponse(10L, "Priya Nair", "+91 98111 22334", null, "Sister"))
        );

        mockMvc.perform(get("/api/users/me").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("ananya@sheild.ai"));

        mockMvc.perform(get("/api/contacts").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].relationship").value("Sister"));
    }

    @Test
    void addContactShouldRequireCsrfAndAcceptValidPayload() throws Exception {
        String token = jwtService.generateToken(new AuthenticatedUser(1L, "ananya@sheild.ai"));
        Cookie authCookie = new Cookie("sheild_auth_token", token);

        String body = """
                {
                  "name": "Priya Nair",
                  "phone": "+91 98111 22334",
                  "email": "priya@example.com",
                  "relationship": "Sister"
                }
                """;

        // Missing CSRF token should be rejected with 403 Forbidden.
        mockMvc.perform(post("/api/contacts")
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        when(contactService.addContact(any())).thenReturn(
                new ContactResponse(10L, "Priya Nair", "+91 98111 22334", "priya@example.com", "Sister")
        );

        mockMvc.perform(post("/api/contacts")
                        .with(csrf())
                        .cookie(authCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name").value("Priya Nair"));
    }
}
