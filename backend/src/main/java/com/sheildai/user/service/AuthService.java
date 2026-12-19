package com.sheildai.user.service;

import com.sheildai.common.exception.ApiException;
import com.sheildai.security.AuthProperties;
import com.sheildai.security.AuthenticatedUser;
import com.sheildai.security.JwtService;
import com.sheildai.security.RateLimitService;
import com.sheildai.user.dto.LoginRequest;
import com.sheildai.user.dto.RegisterRequest;
import com.sheildai.user.dto.SendOtpRequest;
import com.sheildai.user.dto.UserResponse;
import com.sheildai.user.dto.VerifyOtpRequest;
import com.sheildai.user.entity.UserEntity;
import com.sheildai.user.mapper.UserMapper;
import com.sheildai.user.repository.UserRepository;
import java.time.Duration;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Coordinates registration, email OTP activation, login lockout protection, and JWT cookies.
 */
@Service
public class AuthService {

    // Constant-time mitigation dummy hash used when no account matches login email.
    private static final String DUMMY_BCRYPT_HASH =
            "$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5L0Z/8V5Z7B1bW8B6Z8R2zY4xJ1e2";

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final EmailOtpService emailOtpService;
    private final RateLimitService rateLimitService;
    private final JwtService jwtService;
    private final AuthProperties authProperties;

    public AuthService(
            UserRepository userRepository,
            UserMapper userMapper,
            PasswordEncoder passwordEncoder,
            EmailOtpService emailOtpService,
            RateLimitService rateLimitService,
            JwtService jwtService,
            AuthProperties authProperties
    ) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.emailOtpService = emailOtpService;
        this.rateLimitService = rateLimitService;
        this.jwtService = jwtService;
        this.authProperties = authProperties;
    }

    /**
     * Registers a new unverified user and sends an email OTP.
     * Transaction rolls back if email delivery fails so unverified accounts are never activated.
     */
    @Transactional
    public UserResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        rateLimitService.enforceAccountRateLimit("register", normalizedEmail);

        UserEntity existing = userRepository.findByEmailIgnoreCaseForUpdate(normalizedEmail).orElse(null);

        if (existing != null) {
            if (existing.isEmailVerified()) {
                throw new ApiException(HttpStatus.CONFLICT, "An account with this email address already exists.");
            }

            existing.setName(request.name().trim());
            existing.setPhone(request.phone().trim());
            existing.setPasswordHash(passwordEncoder.encode(request.password()));
            UserEntity updated = userRepository.saveAndFlush(existing);
            emailOtpService.issueRegistrationOtp(updated, true);
            return userMapper.toResponse(updated);
        }

        UserEntity newUser = new UserEntity(
                request.name().trim(),
                request.phone().trim(),
                normalizedEmail,
                passwordEncoder.encode(request.password())
        );
        UserEntity saved = userRepository.saveAndFlush(newUser);
        emailOtpService.issueRegistrationOtp(saved, false);
        return userMapper.toResponse(saved);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void resendRegistrationOtp(SendOtpRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        rateLimitService.enforceAccountRateLimit("otp-send", normalizedEmail);

        UserEntity user = userRepository.findByEmailIgnoreCaseForUpdate(normalizedEmail).orElse(null);
        if (user == null || user.isEmailVerified()) {
            // Avoid leaking account existence or verification status on public resend requests.
            return;
        }

        emailOtpService.issueRegistrationOtp(user, true);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public AuthResult verifyRegistrationOtp(VerifyOtpRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        rateLimitService.enforceAccountRateLimit("otp-verify", normalizedEmail);

        UserEntity verifiedUser = emailOtpService.verifyOtp(normalizedEmail, request.code());
        String token = jwtService.generateToken(new AuthenticatedUser(verifiedUser.getId(), verifiedUser.getEmail()));
        return new AuthResult(userMapper.toResponse(verifiedUser), token);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public AuthResult login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        rateLimitService.enforceAccountRateLimit("login", normalizedEmail);

        UserEntity user = userRepository.findByEmailIgnoreCaseForUpdate(normalizedEmail).orElse(null);
        if (user == null) {
            passwordEncoder.matches(request.password(), DUMMY_BCRYPT_HASH);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        Instant now = Instant.now();
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            throw new ApiException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many failed login attempts. Please try again later."
            );
        }

        if (!user.isEmailVerified()) {
            passwordEncoder.matches(request.password(), user.getPasswordHash());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            int nextAttempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(nextAttempts);

            if (nextAttempts >= authProperties.login().maxFailedAttempts()) {
                user.setLockedUntil(now.plus(Duration.ofMinutes(authProperties.login().lockoutMinutes())));
                userRepository.save(user);
                throw new ApiException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Too many failed login attempts. Please try again later."
                );
            }

            userRepository.save(user);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        if (user.getFailedLoginAttempts() > 0 || user.getLockedUntil() != null) {
            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
            userRepository.save(user);
        }

        String token = jwtService.generateToken(new AuthenticatedUser(user.getId(), user.getEmail()));
        return new AuthResult(userMapper.toResponse(user), token);
    }

    public record AuthResult(UserResponse user, String jwtToken) {
    }
}
