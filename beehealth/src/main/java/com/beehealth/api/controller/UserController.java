package com.beehealth.api.controller;

import com.beehealth.api.dto.auth.AuthResponse;
import com.beehealth.api.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public AuthResponse getCurrentUser(Authentication authentication) {
        var user = userRepository.findByEmail(authentication.getName())
                .orElseThrow();

        return new AuthResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                "Utilizator autentificat."
        );
    }
}