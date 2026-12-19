package com.sheildai.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

import com.sheildai.common.exception.ApiException;
import com.sheildai.security.AuthProperties;
import com.sheildai.security.AuthenticatedUser;
import com.sheildai.security.JwtService;
import com.sheildai.security.RateLimitService;
import com.sheildai.user.dto.LoginRequest;
import com.sheildai.user.dto.RegisterRequest;
import com.sheildai.user.entity.UserEntity;
import com.sheildai.user.mapper.UserMapper;
import com.sheildai.user.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailOtpService emailOtpService;

    @Mock
    private RateLimitService rateLimitService;

    @Mock
    private JwtService jwtService;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private AuthService authService;

    @BeforeEach
    void setUp() {
        AuthProperties properties = new AuthProperties(
                new AuthProperties.OtpProperties(6, 5, 60, 5, 5, "test-otp-hmac-secret-at-least-32-chars"),
                new AuthProperties.LoginProperties(5, 15),
                new AuthProperties.RateLimitProperties(20, 10),
                "0 */15 * * * *"
        );
        authService = new AuthService(
                userRepository,
                new UserMapper(),
                passwordEncoder,
                emailOtpService,
                rateLimitService,
                jwtService,
                properties
        );
    }

    @Test
    void registerShouldFailIfEmailDeliveryFails() {
        RegisterRequest request = new RegisterRequest("Ananya", "+91 98765 43210", "ananya@sheild.ai", "Password@123");
        UserEntity saved = new UserEntity("Ananya", "+91 98765 43210", "ananya@sheild.ai", "hash");
        ReflectionTestUtils.setField(saved, "id", 1L);

        when(userRepository.findByEmailIgnoreCaseForUpdate("ananya@sheild.ai")).thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(UserEntity.class))).thenReturn(saved);
        doThrow(new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "SMTP failed"))
                .when(emailOtpService).issueRegistrationOtp(saved, false);

        ApiException ex = assertThrows(ApiException.class, () -> authService.register(request));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
    }

    @Test
    void loginShouldRejectUnverifiedAccountWithGenericMessage() {
        UserEntity unverified = new UserEntity(
                "Ananya", "+91 98765 43210", "ananya@sheild.ai", passwordEncoder.encode("Password@123")
        );
        ReflectionTestUtils.setField(unverified, "id", 1L);
        unverified.setEmailVerified(false);

        when(userRepository.findByEmailIgnoreCaseForUpdate("ananya@sheild.ai")).thenReturn(Optional.of(unverified));

        ApiException ex = assertThrows(
                ApiException.class,
                () -> authService.login(new LoginRequest("ananya@sheild.ai", "Password@123"))
        );
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals("Invalid email or password.", ex.getMessage());
    }

    @Test
    void loginShouldLockAccountAfterFiveFailedAttemptsAndResetOnSuccess() {
        UserEntity user = new UserEntity(
                "Ananya", "+91 98765 43210", "ananya@sheild.ai", passwordEncoder.encode("Password@123")
        );
        ReflectionTestUtils.setField(user, "id", 1L);
        user.setEmailVerified(true);
        user.setFailedLoginAttempts(4);

        when(userRepository.findByEmailIgnoreCaseForUpdate("ananya@sheild.ai")).thenReturn(Optional.of(user));

        ApiException lockEx = assertThrows(
                ApiException.class,
                () -> authService.login(new LoginRequest("ananya@sheild.ai", "WrongPass1"))
        );
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, lockEx.getStatus());
        assertEquals(5, user.getFailedLoginAttempts());

        // Simulate lockout expiry and successful login resetting failed attempts.
        user.setLockedUntil(java.time.Instant.now().minusSeconds(10));
        when(jwtService.generateToken(eq(new AuthenticatedUser(1L, "ananya@sheild.ai")))).thenReturn("jwt-token");

        AuthService.AuthResult result = authService.login(new LoginRequest("ananya@sheild.ai", "Password@123"));
        assertEquals("jwt-token", result.jwtToken());
        assertEquals(0, user.getFailedLoginAttempts());
        assertNull(user.getLockedUntil());
    }
}
