package com.sheildai.user.service;

import com.sheildai.security.RateLimitService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Periodically purges expired OTP challenges and expired rate-limit records.
 */
@Component
public class AuthCleanupScheduler {

    private static final Logger log = LoggerFactory.getLogger(AuthCleanupScheduler.class);

    private final EmailOtpService emailOtpService;
    private final RateLimitService rateLimitService;

    public AuthCleanupScheduler(EmailOtpService emailOtpService, RateLimitService rateLimitService) {
        this.emailOtpService = emailOtpService;
        this.rateLimitService = rateLimitService;
    }

    @Scheduled(cron = "${app.auth.cleanup-cron}")
    public void cleanupExpiredAuthRecords() {
        int removedOtps = emailOtpService.purgeExpiredChallenges();
        int removedRateLimits = rateLimitService.purgeExpiredRecords();
        if (removedOtps > 0 || removedRateLimits > 0) {
            log.debug("Cleaned up {} expired OTP records and {} expired rate-limit records.", removedOtps, removedRateLimits);
        }
    }
}
