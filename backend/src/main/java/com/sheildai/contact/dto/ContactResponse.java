package com.sheildai.contact.dto;

public record ContactResponse(
        Long id,
        String name,
        String phone,
        String email,
        String relationship
) {
}
