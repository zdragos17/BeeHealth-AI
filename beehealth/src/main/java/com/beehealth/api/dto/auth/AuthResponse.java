package com.beehealth.api.dto.auth;

public record AuthResponse(
        Long id,
        String username,
        String email,
        String message
) {}