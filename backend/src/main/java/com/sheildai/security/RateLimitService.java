package com.sheildai.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.sheildai.common.exception.ApiException;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import java.time.Duration;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles IP-based (Bucket4j + Caffeine) and account-based (PostgreSQL) rate limiting.
 */
@Service
public class RateLimitService {

    private final AuthProperties authProperties;
    private final RateLimitRecordRepository rateLimitRecordRepository;

    private final Cache<String, Bucket> ipBuckets = Caffeine.newBuilder()
            .expireAfterAccess(Duration.ofMinutes(10))
            .maximumSize(10_000)
            .build();

    public RateLimitService(
            AuthProperties authProperties,
            RateLimitRecordRepository rateLimitRecordRepository
    ) {
        this.authProperties = authProperties;
        this.rateLimitRecordRepository = rateLimitRecordRepository;
    }

    public boolean tryConsumeIpRequest(String clientIp) {
        Bucket bucket = ipBuckets.get(clientIp, key -> createIpBucket());
        return bucket != null && bucket.tryConsume(1);
    }

    /**
     * Enforces account-scoped per-minute rate limiting with pessimistic locking.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = ApiException.class)
    public void enforceAccountRateLimit(String scope, String email) {
        String normalizedEmail = email == null ? "" : email.trim().toLowerCase();
        String limitKey = scope + ":" + normalizedEmail;
        Instant now = Instant.now();
        Instant windowExpiry = now.plusSeconds(60);
        int maxRequests = authProperties.rateLimit().accountRequestsPerMinute();

        RateLimitRecordEntity record = rateLimitRecordRepository.findByLimitKeyForUpdate(limitKey)
                .orElse(null);

        if (record == null) {
            rateLimitRecordRepository.save(new RateLimitRecordEntity(limitKey, 1, now, windowExpiry));
            return;
        }

        if (record.getExpiresAt().isBefore(now)) {
            record.setAttemptCount(1);
            record.setWindowStartedAt(now);
            record.setExpiresAt(windowExpiry);
            rateLimitRecordRepository.save(record);
            return;
        }

        if (record.getAttemptCount() >= maxRequests) {
            throw new ApiException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many requests for this account. Please wait a minute and try again."
            );
        }

        record.setAttemptCount(record.getAttemptCount() + 1);
        rateLimitRecordRepository.save(record);
    }

    @Transactional
    public int purgeExpiredRecords() {
        return rateLimitRecordRepository.deleteExpiredRecords(Instant.now());
    }

    private Bucket createIpBucket() {
        int limitPerMinute = authProperties.rateLimit().ipRequestsPerMinute();
        Bandwidth limit = Bandwidth.builder()
                .capacity(limitPerMinute)
                .refillGreedy(limitPerMinute, Duration.ofMinutes(1))
                .build();
        return Bucket.builder().addLimit(limit).build();
    }
}
