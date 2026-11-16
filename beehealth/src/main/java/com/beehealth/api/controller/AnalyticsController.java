package com.beehealth.api.controller;

import com.beehealth.api.model.Alert;
import com.beehealth.api.model.SensorData;
import com.beehealth.api.repository.ApiaryRepository;
import com.beehealth.api.repository.SensorDataRepository;
import com.beehealth.api.service.AnalyticsService;
import com.beehealth.api.service.HiveService;
import com.beehealth.api.dto.HiveHealthReportDTO;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final SensorDataRepository sensorRepo;
    private final ApiaryRepository apiaryRepository;
    private final HiveService hiveService;

    public AnalyticsController(
            AnalyticsService analyticsService,
            SensorDataRepository sensorRepo,
            ApiaryRepository apiaryRepository,
            HiveService hiveService) {
        this.analyticsService = analyticsService;
        this.sensorRepo = sensorRepo;
        this.apiaryRepository = apiaryRepository;
        this.hiveService = hiveService;
    }

    @GetMapping("/hive/{hiveId}/health-report")
    public HiveHealthReportDTO getHiveHealthReport(
            @PathVariable Long hiveId,
            Authentication authentication) {

        String email = authentication.getName();
        hiveService.getHiveForUser(hiveId, email);

        return analyticsService.generateHiveHealthReport(hiveId, email);
    }

    @GetMapping("/apiary/{apiaryId}/summary")
    public Map<String, Object> getApiarySummary(
            @PathVariable Long apiaryId,
            @RequestParam(defaultValue = "2026") int year,
            Authentication authentication) {

        requireOwnedApiary(apiaryId, authentication.getName());

        return analyticsService.getApiarySummary(apiaryId, year);
    }

    @PostMapping("/alerts/{alertId}/resolve")
    public Alert resolveAlert(
            @PathVariable Long alertId,
            @RequestParam String notes,
            @RequestParam Boolean queenSpotted,
            @RequestParam Integer broodFrames,
            @RequestParam String healthStatus,
            Authentication authentication) {

        return analyticsService.resolveAlertWithInspection(
                alertId,
                authentication.getName(),
                notes,
                queenSpotted,
                broodFrames,
                healthStatus
        );
    }

    @GetMapping("/apiary/{apiaryId}/alerts/active")
    public List<Alert> getActiveAlertsForApiary(
            @PathVariable Long apiaryId,
            Authentication authentication) {

        requireOwnedApiary(apiaryId, authentication.getName());

        return analyticsService.getActiveAlertsForApiary(apiaryId);
    }

    @PostMapping("/sensors/batch")
    public String saveBatchSensors(
            @RequestBody List<SensorData> sensorDataList,
            Authentication authentication) {

        String email = authentication.getName();

        for (SensorData sensorData : sensorDataList) {
            if (sensorData.getHive() == null
                    || sensorData.getHive().getId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Fiecare citire trebuie asociată unui stup."
                );
            }

            var ownedHive = hiveService.getHiveForUser(
                    sensorData.getHive().getId(),
                    email
            );
            sensorData.setId(null);
            sensorData.setHive(ownedHive);
        }

        sensorRepo.saveAll(sensorDataList);

        return "Saved " + sensorDataList.size() + " records successfully.";
    }

    private void requireOwnedApiary(Long apiaryId, String email) {
        apiaryRepository.findByIdAndUserEmail(apiaryId, email)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND)
                );
    }
}
