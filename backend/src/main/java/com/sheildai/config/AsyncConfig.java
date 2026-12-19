package com.sheildai.config;

import java.util.concurrent.Executor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/**
 * Thread pool configuration for asynchronous background jobs:
 * notification outbox dispatch, missed check-in escalations, and RAG embedding tasks.
 */
@Configuration
@EnableAsync
public class AsyncConfig {

    @Bean(name = "sheildAsyncExecutor")
    public Executor sheildAsyncExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(8);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("sheild-async-");
        executor.initialize();
        return executor;
    }
}

