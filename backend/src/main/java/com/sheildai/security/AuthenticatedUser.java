package com.sheildai.security;

/**
 * Lightweight authenticated principal stored in Spring Security's SecurityContext.
 */
public record AuthenticatedUser(
        Long id,
        String email
) {
}
