package com.sheildai.user.mapper;

import com.sheildai.user.dto.UserResponse;
import com.sheildai.user.entity.UserEntity;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserResponse toResponse(UserEntity user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getPhone(),
                user.getEmail(),
                user.isEmailVerified()
        );
    }
}
