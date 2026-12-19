package com.sheildai.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * In-memory Caffeine cache configuration for slow-changing read data
 * (places, geocoded routes, user profiles, trusted contacts).
 *
 * IMPORTANT: Never cache live GPS locations, SOS states, or active check-in status.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager cacheManager = new CaffeineCacheManager(
                "places",
                "routes",
                "userProfiles",
                "trustedContacts"
        );
        cacheManager.setCaffeine(
                Caffeine.newBuilder()
                        .expireAfterWrite(Duration.ofMinutes(15))
                        .maximumSize(2_000)
        );
        return cacheManager;
    }
}

