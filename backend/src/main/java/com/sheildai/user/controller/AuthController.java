package com.sheildai.user.controller;

import com.sheildai.common.response.ApiResponse;
import com.sheildai.security.JwtService;
import com.sheildai.user.dto.LoginRequest;
import com.sheildai.user.dto.RegisterRequest;
import com.sheildai.user.dto.SendOtpRequest;
import com.sheildai.user.dto.UserResponse;
import com.sheildai.user.dto.VerifyOtpRequest;
import com.sheildai.user.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for registration, Email OTP verification, login, logout, and CSRF cookie issuance.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;

    public AuthController(AuthService authService, JwtService jwtService) {
        this.authService = authService;
        this.jwtService = jwtService;
    }

    @GetMapping("/csrf")
    public ResponseEntity<ApiResponse<Void>> csrf(HttpServletRequest request) {
        CsrfToken token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        if (token != null) {
            // Accessing getToken() forces DeferredCsrfToken to write the XSRF-TOKEN cookie.
            token.getToken();
        }
        return ResponseEntity.ok(ApiResponse.ok("CSRF token issued.", null));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody RegisterRequest request) {
        UserResponse user = authService.register(request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Registration pending verification. Please check your email for the 6-digit code.", user));
    }

    @PostMapping("/otp/send")
    public ResponseEntity<ApiResponse<Void>> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        authService.resendRegistrationOtp(request);
        return ResponseEntity.ok(
                ApiResponse.ok("If your account is pending verification, a verification code has been sent.", null)
        );
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<ApiResponse<UserResponse>> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request,
            HttpServletResponse response
    ) {
        AuthService.AuthResult result = authService.verifyRegistrationOtp(request);
        ResponseCookie cookie = jwtService.buildAuthCookie(result.jwtToken());
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return ResponseEntity.ok(ApiResponse.ok("Email verified and account activated.", result.user()));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<UserResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {
        AuthService.AuthResult result = authService.login(request);
        ResponseCookie cookie = jwtService.buildAuthCookie(result.jwtToken());
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return ResponseEntity.ok(ApiResponse.ok("Signed in successfully.", result.user()));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletResponse response) {
        ResponseCookie clearedCookie = jwtService.clearAuthCookie();
        response.addHeader(HttpHeaders.SET_COOKIE, clearedCookie.toString());

        return ResponseEntity.ok(ApiResponse.ok("Signed out successfully.", null));
    }
}
