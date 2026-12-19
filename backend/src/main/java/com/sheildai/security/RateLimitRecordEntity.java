package com.sheildai.security;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Persistent rate-limit window record used for account-scoped throttling and cleanup.
 */
@Entity
@Table(name = "rate_limit_records")
public class RateLimitRecordEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "limit_key", nullable = false, unique = true, length = 180)
    private String limitKey;

    @Column(name = "attempt_count", nullable = false)
    private int attemptCount;

    @Column(name = "window_started_at", nullable = false)
    private Instant windowStartedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected RateLimitRecordEntity() {
    }

    public RateLimitRecordEntity(String limitKey, int attemptCount, Instant windowStartedAt, Instant expiresAt) {
        this.limitKey = limitKey;
        this.attemptCount = attemptCount;
        this.windowStartedAt = windowStartedAt;
        this.expiresAt = expiresAt;
    }

    public Long getId() {
        return id;
    }

    public String getLimitKey() {
        return limitKey;
    }

    public int getAttemptCount() {
        return attemptCount;
    }

    public void setAttemptCount(int attemptCount) {
        this.attemptCount = attemptCount;
    }

    public Instant getWindowStartedAt() {
        return windowStartedAt;
    }

    public void setWindowStartedAt(Instant windowStartedAt) {
        this.windowStartedAt = windowStartedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }
}
