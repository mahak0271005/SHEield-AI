package com.sheildai.contact.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ContactRequest(
        @NotBlank(message = "Contact name is required.")
        @Size(min = 2, max = 100, message = "Contact name must be between 2 and 100 characters.")
        String name,

        @NotBlank(message = "Phone number is required.")
        @Pattern(regexp = "^\\+?[\\d\\s()-]{8,20}$", message = "Please enter a valid phone number.")
        String phone,

        @Email(message = "Please enter a valid email address.")
        @Size(max = 150, message = "Email address must be 150 characters or fewer.")
        String email,

        @Size(max = 50, message = "Relationship must be 50 characters or fewer.")
        String relationship
) {
}
