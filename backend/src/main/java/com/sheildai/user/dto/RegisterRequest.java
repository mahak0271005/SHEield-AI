package com.sheildai.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Full name is required.")
        @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
        String name,

        @NotBlank(message = "Phone number is required.")
        @Pattern(regexp = "^\\+?[\\d\\s()-]{8,20}$", message = "Please enter a valid phone number.")
        String phone,

        @NotBlank(message = "Email address is required.")
        @Email(message = "Please enter a valid email address.")
        @Size(max = 150, message = "Email address must be 150 characters or fewer.")
        String email,

        @NotBlank(message = "Password is required.")
        @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters.")
        @Pattern(
                regexp = "^(?=.*[A-Z])(?=.*\\d).+$",
                message = "Password must include at least one uppercase letter and one number."
        )
        String password
) {
}
