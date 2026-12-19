package com.sheildai.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required.")
        @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
        String name,

        @NotBlank(message = "Phone number is required.")
        @Pattern(regexp = "^\\+?[\\d\\s()-]{8,20}$", message = "Please enter a valid phone number.")
        String phone
) {
}
