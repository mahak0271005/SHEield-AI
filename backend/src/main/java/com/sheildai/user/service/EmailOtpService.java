package com.sheildai.user.service;

import com.sheildai.common.exception.ApiException;
import com.sheildai.security.AuthProperties;
import com.sheildai.user.entity.EmailOtpChallengeEntity;
import com.sheildai.user.entity.UserEntity;
import com.sheildai.user.repository.EmailOtpChallengeRepository;
import com.sheildai.user.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages Email OTP generation, hashed storage, cooldown/resend limits,
 * invalidation on resend, and verification attempt tracking.
 */
@Service
public class EmailOtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final AuthProperties authProperties;
    private final UserRepository userRepository;
    private final EmailOtpChallengeRepository otpRepository;
    private final AuthEmailService authEmailService;

    public EmailOtpService(
            AuthProperties authProperties,
            UserRepository userRepository,
            EmailOtpChallengeRepository otpRepository,
            AuthEmailService authEmailService
    ) {
        this.authProperties = authProperties;
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.authEmailService = authEmailService;
    }

    /**
     * Generates a fresh 6-digit OTP, invalidates any prior active OTP, persists the
     * HMAC-hashed challenge, and dispatches the verification email.
     */
    @Transactional
    public void issueRegistrationOtp(UserEntity user, boolean isResend) {
        Instant now = Instant.now();
        AuthProperties.OtpProperties otpConfig = authProperties.otp();

        EmailOtpChallengeEntity activeChallenge = otpRepository.findActiveByUserIdForUpdate(user.getId())
                .orElse(null);

        EmailOtpChallengeEntity latestChallenge = activeChallenge != null
                ? activeChallenge
                : otpRepository.findTopByUserIdOrderByIdDesc(user.getId()).orElse(null);

        int nextResendCount = 0;
        Instant windowStart = now;

        if (latestChallenge != null) {
            Instant cooldownEnd = latestChallenge.getLastSentAt().plusSeconds(otpConfig.resendCooldownSeconds());
            if (isResend && cooldownEnd.isAfter(now)) {
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Please wait before requesting a new verification code."
                );
            }

            boolean withinHourWindow = latestChallenge.getResendWindowStartedAt()
                    .plus(Duration.ofHours(1))
                    .isAfter(now);

            if (withinHourWindow) {
                int currentResends = latestChallenge.getResendCount();
                if (isResend || activeChallenge != null) {
                    if (currentResends >= otpConfig.maxResendsPerHour()) {
                        throw new ApiException(
                                HttpStatus.TOO_MANY_REQUESTS,
                                "Maximum resend attempts reached. Please try again in an hour."
                        );
                    }
                    nextResendCount = currentResends + 1;
                } else {
                    nextResendCount = currentResends;
                }
                windowStart = latestChallenge.getResendWindowStartedAt();
            } else if (isResend) {
                nextResendCount = 1;
            }
        } else if (isResend) {
            nextResendCount = 1;
        }

        if (activeChallenge != null) {
            activeChallenge.setInvalidatedAt(now);
            otpRepository.saveAndFlush(activeChallenge);
        }

        String rawOtp = generateNumericOtp(otpConfig.length());
        String otpHash = hashOtp(user.getId(), user.getEmail(), rawOtp);
        Instant expiresAt = now.plus(Duration.ofMinutes(otpConfig.expiryMinutes()));

        EmailOtpChallengeEntity newChallenge = new EmailOtpChallengeEntity(
                user.getId(),
                user.getEmail(),
                otpHash,
                expiresAt,
                nextResendCount,
                windowStart,
                now
        );
        otpRepository.save(newChallenge);

        // If SMTP fails, the transaction rolls back so no unverified/unusable OTP state persists.
        authEmailService.sendRegistrationOtp(user.getEmail(), user.getName(), rawOtp, otpConfig.expiryMinutes());
    }

    /**
     * Verifies a 6-digit OTP under pessimistic locks so concurrent requests cannot
     * bypass the maximum failed attempt limit.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public UserEntity verifyOtp(String email, String code) {
        Instant now = Instant.now();
        AuthProperties.OtpProperties otpConfig = authProperties.otp();

        UserEntity user = userRepository.findByEmailIgnoreCaseForUpdate(email.trim())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid or expired verification code."
                ));

        if (user.isEmailVerified()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email address is already verified.");
        }

        EmailOtpChallengeEntity challenge = otpRepository.findActiveByUserIdForUpdate(user.getId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid or expired verification code."
                ));

        if (challenge.getExpiresAt().isBefore(now)) {
            challenge.setInvalidatedAt(now);
            otpRepository.save(challenge);
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Verification code has expired. Please request a new code."
            );
        }

        if (challenge.getAttemptCount() >= otpConfig.maxVerifyAttempts()) {
            challenge.setInvalidatedAt(now);
            otpRepository.save(challenge);
            throw new ApiException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many incorrect verification attempts. Please request a new code."
            );
        }

        String expectedHash = challenge.getOtpHash();
        String candidateHash = hashOtp(user.getId(), user.getEmail(), code.trim());

        boolean matches = MessageDigest.isEqual(
                expectedHash.getBytes(StandardCharsets.UTF_8),
                candidateHash.getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            int nextAttempts = challenge.getAttemptCount() + 1;
            challenge.setAttemptCount(nextAttempts);

            if (nextAttempts >= otpConfig.maxVerifyAttempts()) {
                challenge.setInvalidatedAt(now);
                otpRepository.save(challenge);
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Too many incorrect verification attempts. Please request a new code."
                );
            }

            otpRepository.save(challenge);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid verification code.");
        }

        challenge.setVerifiedAt(now);
        otpRepository.save(challenge);

        user.setEmailVerified(true);
        return userRepository.save(user);
    }

    @Transactional
    public int purgeExpiredChallenges() {
        Instant now = Instant.now();
        Instant hourCutoff = now.minus(Duration.ofHours(1));
        return otpRepository.deleteExpiredOrClosed(hourCutoff, now);
    }

    private String generateNumericOtp(int length) {
        int bound = (int) Math.pow(10, length);
        int value = SECURE_RANDOM.nextInt(bound);
        return String.format("%0" + length + "d", value);
    }

    private String hashOtp(Long userId, String email, String otp) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            byte[] keyBytes = authProperties.otp().hashSecret().getBytes(StandardCharsets.UTF_8);
            mac.init(new SecretKeySpec(keyBytes, "HmacSHA256"));
            String input = userId + ":" + email.toLowerCase() + ":" + otp;
            byte[] digest = mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Unable to hash verification code.", ex);
        }
    }
}
