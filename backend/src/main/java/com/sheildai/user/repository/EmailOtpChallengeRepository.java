package com.sheildai.user.repository;

import com.sheildai.user.entity.EmailOtpChallengeEntity;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmailOtpChallengeRepository extends JpaRepository<EmailOtpChallengeEntity, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT c FROM EmailOtpChallengeEntity c
            WHERE c.userId = :userId
              AND c.verifiedAt IS NULL
              AND c.invalidatedAt IS NULL
            """)
    Optional<EmailOtpChallengeEntity> findActiveByUserIdForUpdate(@Param("userId") Long userId);

    Optional<EmailOtpChallengeEntity> findTopByUserIdOrderByIdDesc(Long userId);

    @Modifying
    @Query("""
            DELETE FROM EmailOtpChallengeEntity c
            WHERE c.createdAt < :cutoff
              AND (c.expiresAt < :now OR c.verifiedAt IS NOT NULL OR c.invalidatedAt IS NOT NULL)
            """)
    int deleteExpiredOrClosed(@Param("cutoff") Instant cutoff, @Param("now") Instant now);
}
