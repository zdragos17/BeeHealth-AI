package com.beehealth.api.service;

import com.beehealth.api.dto.auth.AuthResponse;
import com.beehealth.api.dto.auth.RegisterRequest;
import com.beehealth.api.model.EmailVerificationToken;
import com.beehealth.api.model.User;
import com.beehealth.api.repository.EmailVerificationTokenRepository;
import com.beehealth.api.repository.UserRepository;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository users;
    private final EmailVerificationTokenRepository verificationTokens;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;

    public AuthService(
            UserRepository users,
            EmailVerificationTokenRepository verificationTokens,
            PasswordEncoder passwordEncoder,
            JavaMailSender mailSender) {
        this.users = users;
        this.verificationTokens = verificationTokens;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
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
        user.setEmailVerified(false);

        User savedUser = users.save(user);

        String tokenValue = UUID.randomUUID().toString();
        EmailVerificationToken verificationToken = new EmailVerificationToken();
        verificationToken.setToken(tokenValue);
        verificationToken.setUser(savedUser);
        verificationToken.setExpiresAt(LocalDateTime.now().plusHours(24));
        verificationTokens.save(verificationToken);

        sendVerificationEmail(savedUser.getEmail(), savedUser.getUsername(), tokenValue);

        return new AuthResponse(
                savedUser.getId(),
                savedUser.getUsername(),
                savedUser.getEmail(),
                "Cont creat. Verifică emailul pentru activare."
        );
    }

    @Transactional
    public AuthResponse verifyEmail(String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Tokenul de verificare lipsește.");
        }

        EmailVerificationToken verificationToken = verificationTokens.findByToken(token.trim())
                .orElseThrow(() -> new IllegalArgumentException("Token de verificare invalid."));

        if (verificationToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            verificationTokens.delete(verificationToken);
            throw new IllegalArgumentException("Tokenul de verificare a expirat.");
        }

        User user = verificationToken.getUser();
        user.setEmailVerified(true);
        User savedUser = users.save(user);

        verificationTokens.delete(verificationToken);

        return new AuthResponse(
                savedUser.getId(),
                savedUser.getUsername(),
                savedUser.getEmail(),
                "Email verificat cu succes. Te poți autentifica."
        );
    }

    private void sendVerificationEmail(String toEmail, String username, String token) {
        String verifyUrl = "http://localhost:5173/verify-email?token=" + token;

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("noreply@beehealth.local");
        message.setTo(toEmail);
        message.setSubject("BeeHealth - Confirmare adresă de email");
        message.setText(
                "Salut, " + username + "!\n\n" +
                        "Activează contul tău BeeHealth accesând linkul de mai jos (valabil 24 de ore):\n" +
                        verifyUrl + "\n\n" +
                        "Echipa BeeHealth"
        );

        mailSender.send(message);
    }
}