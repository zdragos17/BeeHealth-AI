package com.beehealth.api.config; // ajustează pachetul

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Necesar doar dacă frontend-ul e servit de pe alt domeniu (producție). În dev, proxy-ul Vite e suficient. */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Value("${beehealth.cors.allowed-origins:http://localhost:5173}")
    private String[] allowedOrigins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS");
    }
}
