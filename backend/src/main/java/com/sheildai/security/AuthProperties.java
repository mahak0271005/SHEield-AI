package com.sheildai.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Externalized configuration for Email OTP rules, login lockout, rate limits, and cleanup.
 */
@ConfigurationProperties(prefix = "app.auth")
public record AuthProperties(
        OtpProperties otp,
        LoginProperties login,
        RateLimitProperties rateLimit,
        String cleanupCron
) {
    public record OtpProperties(
            int length,
            int expiryMinutes,
            int resendCooldownSeconds,
            int maxResendsPerHour,
            int maxVerifyAttempts,
            String hashSecret
    ) {
    }

    public record LoginProperties(
            int maxFailedAttempts,
            int lockoutMinutes
    ) {
    }

    public record RateLimitProperties(
            int ipRequestsPerMinute,
            int accountRequestsPerMinute
    ) {
    }
}
