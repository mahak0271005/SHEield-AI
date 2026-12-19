package com.sheildai.security;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RateLimitRecordRepository extends JpaRepository<RateLimitRecordEntity, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM RateLimitRecordEntity r WHERE r.limitKey = :limitKey")
    Optional<RateLimitRecordEntity> findByLimitKeyForUpdate(@Param("limitKey") String limitKey);

    @Modifying
    @Query("DELETE FROM RateLimitRecordEntity r WHERE r.expiresAt < :cutoff")
    int deleteExpiredRecords(@Param("cutoff") Instant cutoff);
}
