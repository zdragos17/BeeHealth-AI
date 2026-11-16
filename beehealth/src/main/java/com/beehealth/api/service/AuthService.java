package com.beehealth.api.service;

import com.beehealth.api.dto.auth.AuthResponse;
import com.beehealth.api.dto.auth.RegisterRequest;
import com.beehealth.api.model.User;
import com.beehealth.api.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository users,
            PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim();

        if (users.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "Există deja un cont cu această adresă de email."
            );
        }

        if (users.existsByUsername(username)) {
            throw new IllegalArgumentException(
                    "Acest nume de utilizator este deja folosit."
            );
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole("APICULTOR");
        user.setEmailVerified(true);

        User savedUser = users.save(user);

        return new AuthResponse(
                savedUser.getId(),
                savedUser.getUsername(),
                savedUser.getEmail(),
                "Cont creat. Te poți autentifica."
        );
    }
}