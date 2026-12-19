package com.sheildai.user.service;

import com.sheildai.common.exception.ApiException;
import com.sheildai.security.SecurityUtils;
import com.sheildai.user.dto.ChangePasswordRequest;
import com.sheildai.user.dto.UpdateProfileRequest;
import com.sheildai.user.dto.UserResponse;
import com.sheildai.user.entity.UserEntity;
import com.sheildai.user.mapper.UserMapper;
import com.sheildai.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages authenticated user profile retrieval, updates, password changes, and account deletion.
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            UserMapper userMapper,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser() {
        Long userId = SecurityUtils.getCurrentUserId();
        UserEntity user = findOwnedUser(userId);
        return userMapper.toResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(UpdateProfileRequest request) {
        Long userId = SecurityUtils.getCurrentUserId();
        UserEntity user = findOwnedUser(userId);

        user.setName(request.name().trim());
        user.setPhone(request.phone().trim());

        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        Long userId = SecurityUtils.getCurrentUserId();
        UserEntity user = findOwnedUser(userId);

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be different from your current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public void deleteCurrentUser() {
        Long userId = SecurityUtils.getCurrentUserId();
        UserEntity user = findOwnedUser(userId);
        userRepository.delete(user);
    }

    private UserEntity findOwnedUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User account not found."));
    }
}
