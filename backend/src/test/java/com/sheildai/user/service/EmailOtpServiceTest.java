package com.sheildai.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.sheildai.common.exception.ApiException;
import com.sheildai.security.AuthProperties;
import com.sheildai.user.entity.EmailOtpChallengeEntity;
import com.sheildai.user.entity.UserEntity;
import com.sheildai.user.repository.EmailOtpChallengeRepository;
import com.sheildai.user.repository.UserRepository;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class EmailOtpServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailOtpChallengeRepository otpRepository;

    @Mock
    private AuthEmailService authEmailService;

    private EmailOtpService emailOtpService;
    private UserEntity user;

    @BeforeEach
    void setUp() {
        AuthProperties properties = new AuthProperties(
                new AuthProperties.OtpProperties(6, 5, 60, 5, 5, "test-otp-hmac-secret-at-least-32-chars"),
                new AuthProperties.LoginProperties(5, 15),
                new AuthProperties.RateLimitProperties(20, 10),
                "0 */15 * * * *"
        );
        emailOtpService = new EmailOtpService(properties, userRepository, otpRepository, authEmailService);

        user = new UserEntity("Ananya Sharma", "+91 98765 43210", "ananya@sheild.ai", "hash");
        ReflectionTestUtils.setField(user, "id", 1L);
    }

    @Test
    void issueOtpShouldHashCodeAndSendEmail() {
        when(otpRepository.findActiveByUserIdForUpdate(1L)).thenReturn(Optional.empty());
        when(otpRepository.findTopByUserIdOrderByIdDesc(1L)).thenReturn(Optional.empty());

        emailOtpService.issueRegistrationOtp(user, false);

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(authEmailService).sendRegistrationOtp(eq("ananya@sheild.ai"), eq("Ananya Sharma"), otpCaptor.capture(), eq(5));
        String sentOtp = otpCaptor.getValue();
        assertTrue(sentOtp.matches("^\\d{6}$"));

        ArgumentCaptor<EmailOtpChallengeEntity> challengeCaptor = ArgumentCaptor.forClass(EmailOtpChallengeEntity.class);
        verify(otpRepository).save(challengeCaptor.capture());
        assertNotEquals(sentOtp, challengeCaptor.getValue().getOtpHash());
    }

    @Test
    void resendOtpWithinCooldownShouldReturn429() {
        Instant now = Instant.now();
        EmailOtpChallengeEntity active = new EmailOtpChallengeEntity(
                1L, "ananya@sheild.ai", "hash", now.plusSeconds(300), 0, now, now.minusSeconds(20)
        );
        when(otpRepository.findActiveByUserIdForUpdate(1L)).thenReturn(Optional.of(active));

        ApiException ex = assertThrows(ApiException.class, () -> emailOtpService.issueRegistrationOtp(user, true));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
    }

    @Test
    void resendOtpAfterMaxResendsPerHourShouldReturn429() {
        Instant now = Instant.now();
        EmailOtpChallengeEntity active = new EmailOtpChallengeEntity(
                1L, "ananya@sheild.ai", "hash", now.plusSeconds(300), 5, now.minusSeconds(600), now.minusSeconds(90)
        );
        when(otpRepository.findActiveByUserIdForUpdate(1L)).thenReturn(Optional.of(active));

        ApiException ex = assertThrows(ApiException.class, () -> emailOtpService.issueRegistrationOtp(user, true));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
    }

    @Test
    void resendOtpShouldInvalidatePreviousChallenge() {
        Instant now = Instant.now();
        EmailOtpChallengeEntity previous = new EmailOtpChallengeEntity(
                1L, "ananya@sheild.ai", "old-hash", now.plusSeconds(300), 1, now.minusSeconds(120), now.minusSeconds(70)
        );
        when(otpRepository.findActiveByUserIdForUpdate(1L)).thenReturn(Optional.of(previous));

        emailOtpService.issueRegistrationOtp(user, true);

        assertNotNull(previous.getInvalidatedAt());
        verify(otpRepository).saveAndFlush(previous);
        verify(authEmailService).sendRegistrationOtp(eq("ananya@sheild.ai"), eq("Ananya Sharma"), any(), anyInt());
    }

    @Test
    void verifyOtpShouldActivateAccountWhenValidCodeProvided() {
        when(otpRepository.findActiveByUserIdForUpdate(1L)).thenReturn(Optional.empty());
        when(otpRepository.findTopByUserIdOrderByIdDesc(1L)).thenReturn(Optional.empty());
        emailOtpService.issueRegistrationOtp(user, false);

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(authEmailService).sendRegistrationOtp(eq("ananya@sheild.ai"), eq("Ananya Sharma"), otpCaptor.capture(), eq(5));
        ArgumentCaptor<EmailOtpChallengeEntity> savedChallenge = ArgumentCaptor.forClass(EmailOtpChallengeEntity.class);
        verify(otpRepository).save(savedChallenge.capture());

        when(userRepository.findByEmailIgnoreCaseForUpdate("ananya@sheild.ai")).thenReturn(Optional.of(user));
        when(otpRepository.findActiveByUserIdForUpdate(1L)).thenReturn(Optional.of(savedChallenge.getValue()));
        when(userRepository.save(any(UserEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        UserEntity verified = emailOtpService.verifyOtp("ananya@sheild.ai", otpCaptor.getValue());
        assertTrue(verified.isEmailVerified());
        assertNotNull(savedChallenge.getValue().getVerifiedAt());
    }

    @Test
    void verifyOtpShouldInvalidateAfterFiveWrongAttempts() {
        Instant now = Instant.now();
        EmailOtpChallengeEntity challenge = new EmailOtpChallengeEntity(
                1L, "ananya@sheild.ai", "0000000000000000000000000000000000000000000000000000000000000000",
                now.plusSeconds(300), 0, now, now
        );
        challenge.setAttemptCount(4);

        when(userRepository.findByEmailIgnoreCaseForUpdate("ananya@sheild.ai")).thenReturn(Optional.of(user));
        when(otpRepository.findActiveByUserIdForUpdate(1L)).thenReturn(Optional.of(challenge));

        ApiException ex = assertThrows(ApiException.class, () -> emailOtpService.verifyOtp("ananya@sheild.ai", "999999"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        assertEquals(5, challenge.getAttemptCount());
        assertNotNull(challenge.getInvalidatedAt());
    }
}
