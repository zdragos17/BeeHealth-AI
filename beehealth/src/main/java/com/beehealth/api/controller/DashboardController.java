package com.beehealth.api.controller;

import com.beehealth.api.repository.ApiaryRepository;
import com.beehealth.api.repository.HiveRepository;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final ApiaryRepository apiaryRepository;
    private final HiveRepository hiveRepository;

    public DashboardController(
            ApiaryRepository apiaryRepository,
            HiveRepository hiveRepository) {
        this.apiaryRepository = apiaryRepository;
        this.hiveRepository = hiveRepository;
    }

    @GetMapping("/stats")
    public Map<String, Long> getDashboardStats(
            Authentication authentication) {
        String email = authentication.getName();

        Map<String, Long> stats = new HashMap<>();
        stats.put("totalApiaries", apiaryRepository.countByUserEmail(email));
        stats.put("totalHives", hiveRepository.countByApiaryUserEmail(email));
        stats.put(
                "orphanHives",
                hiveRepository.countByQueenStatusAndApiaryUserEmail(
                        "ORFAN",
                        email
                )
        );
        stats.put(
                "incertHives",
                hiveRepository.countByQueenStatusAndApiaryUserEmail(
                        "INCERT",
                        email
                )
        );

        return stats;
    }
}