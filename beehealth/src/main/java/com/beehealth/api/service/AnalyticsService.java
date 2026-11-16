package com.beehealth.api.service;

import com.beehealth.api.dto.HiveHealthReportDTO;
import com.beehealth.api.model.Alert;
import com.beehealth.api.model.Inspection;
import com.beehealth.api.repository.AlertRepository;
import com.beehealth.api.repository.HarvestRepository;
import com.beehealth.api.repository.InspectionRepository;
import com.beehealth.api.repository.SensorDataRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AnalyticsService {

    private final SensorDataRepository sensorRepo;
    private final AlertRepository alertRepo;
    private final HarvestRepository harvestRepo;
    private final InspectionRepository inspectionRepo;

    public AnalyticsService(
            SensorDataRepository sensorRepo,
            AlertRepository alertRepo,
            HarvestRepository harvestRepo,
            InspectionRepository inspectionRepo) {
        this.sensorRepo = sensorRepo;
        this.alertRepo = alertRepo;
        this.harvestRepo = harvestRepo;
        this.inspectionRepo = inspectionRepo;
    }

    public HiveHealthReportDTO generateHiveHealthReport(
            Long hiveId,
            String email) {

        HiveHealthReportDTO report = new HiveHealthReportDTO();
        report.setHiveId(hiveId);

        sensorRepo
                .findTopByHiveIdAndHiveApiaryUserEmailOrderByTimestampDesc(
                        hiveId,
                        email
                )
                .ifPresent(sensor -> {
                    report.setCurrentTemperature(sensor.getTemperature());
                    report.setCurrentHumidity(sensor.getHumidity());
                    report.setAiQueenStatus(sensor.getQueenStatus());
                });

        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);

        Double avgTemp = sensorRepo.getAverageTemperatureForHiveSince(
                hiveId,
                email,
                sevenDaysAgo
        );

        report.setAverageTempLast7Days(
                avgTemp != null
                        ? Math.round(avgTemp * 100.0) / 100.0
                        : null
        );

        long activeAlerts = alertRepo.findByHiveId(hiveId)
                .stream()
                .filter(alert -> !Boolean.TRUE.equals(alert.getResolved()))
                .count();

        report.setActiveAlertsCount(activeAlerts);

        List<Inspection> inspections =
                inspectionRepo.findByHiveId(hiveId);

        if (!inspections.isEmpty()) {
            report.setLastInspectionHealth(
                    inspections.get(inspections.size() - 1)
                            .getHealthStatus()
            );
        } else {
            report.setLastInspectionHealth("UNKNOWN");
        }

        return report;
    }

    @Transactional
    public Alert resolveAlertWithInspection(
            Long alertId,
            String email,
            String resolutionNotes,
            Boolean queenSpotted,
            Integer broodFrames,
            String healthStatus) {

        Alert alert = alertRepo
                .findByIdAndHiveApiaryUserEmail(alertId, email)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND)
                );

        if (Boolean.TRUE.equals(alert.getResolved())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Alerta este deja rezolvată."
            );
        }

        Inspection inspection = new Inspection();
        inspection.setHive(alert.getHive());
        inspection.setInspectionDate(LocalDateTime.now());
        inspection.setQueenSpotted(queenSpotted);
        inspection.setBroodFrames(broodFrames);
        inspection.setHealthStatus(healthStatus);
        inspection.setNotes(
                "Inspecție efectuată la rezolvarea alertei #"
                        + alertId
                        + ": "
                        + resolutionNotes.trim()
        );

        inspectionRepo.save(inspection);

        if (Boolean.TRUE.equals(queenSpotted)) {
            alert.getHive().setQueenStatus("NORMAL");
        } else {
            alert.getHive().setQueenStatus("ORFAN");
        }

        alert.setResolved(true);
        return alertRepo.save(alert);
    }

    public Map<String, Object> getApiarySummary(
            Long apiaryId,
            int year) {

        List<Alert> unresolvedAlerts =
                alertRepo.findUnresolvedAlertsByApiary(apiaryId);

        Double totalHarvest =
                harvestRepo.calculateTotalHarvestForApiaryInYear(
                        apiaryId,
                        year
                );

        Map<String, Object> summary = new HashMap<>();
        summary.put("apiaryId", apiaryId);
        summary.put("criticalAlertsCount", unresolvedAlerts.size());
        summary.put(
                "totalHoneyYieldKg",
                totalHarvest != null ? totalHarvest : 0.0
        );
        summary.put("requiresAttention", !unresolvedAlerts.isEmpty());

        return summary;
    }

    public List<Alert> getActiveAlertsForApiary(Long apiaryId) {
        return alertRepo.findUnresolvedAlertsByApiary(apiaryId);
    }
}