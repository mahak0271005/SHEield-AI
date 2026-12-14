package com.sheildai.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class SecurityFoundationTest {

    @Test
    void passwordEncoderUsesBCrypt() {
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        String hash = encoder.encode("Password@123");

        assertNotEquals("Password@123", hash);
        assertTrue(encoder.matches("Password@123", hash));
    }

    @Test
    void jwtPropertiesBindExpectedValues() {
        JwtProperties properties = new JwtProperties(
                "test-secret-key-at-least-32-characters-long",
                900_000L,
                "sheild_auth_token",
                false
        );

        assertEquals("sheild_auth_token", properties.cookieName());
        assertEquals(900_000L, properties.expirationMs());
    }
}
