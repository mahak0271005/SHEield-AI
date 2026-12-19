package com.sheildai.contact.dto;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.contacts")
public record ContactProperties(
        int maxPerUser
) {
}
