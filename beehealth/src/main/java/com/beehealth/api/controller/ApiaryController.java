package com.beehealth.api.controller;

import com.beehealth.api.model.Apiary;
import com.beehealth.api.service.ApiaryService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/apiaries")
public class ApiaryController {

    private final ApiaryService apiaryService;

    public ApiaryController(ApiaryService apiaryService) {
        this.apiaryService = apiaryService;
    }

    @GetMapping
    public List<Apiary> getMyApiaries(Authentication authentication) {
        return apiaryService.getMyApiaries(authentication.getName());
    }

    @PostMapping
    public Apiary createApiary(
            @RequestBody Apiary apiary,
            Authentication authentication) {
        return apiaryService.createApiary(
                apiary,
                authentication.getName()
        );
    }

    @PutMapping("/{id}")
    public Apiary updateApiary(
            @PathVariable Long id,
            @RequestBody Apiary apiary,
            Authentication authentication) {
        return apiaryService.updateApiary(
                id,
                apiary,
                authentication.getName()
        );
    }

    @DeleteMapping("/{id}")
    public void deleteApiary(
            @PathVariable Long id,
            Authentication authentication) {
        apiaryService.deleteApiary(id, authentication.getName());
    }
}