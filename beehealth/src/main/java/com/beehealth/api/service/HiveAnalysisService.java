package com.beehealth.api.service;

import com.beehealth.api.model.Alert;
import com.beehealth.api.model.Hive;
import com.beehealth.api.model.HiveAnalysis;
import com.beehealth.api.repository.AlertRepository;
import com.beehealth.api.repository.HiveAnalysisRepository;
import com.beehealth.api.repository.HiveRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.util.HashMap;
import java.util.Map;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;

import java.time.LocalDateTime;

@Service
public class HiveAnalysisService {

    private final HiveRepository hiveRepository;
    private final HiveAnalysisRepository analysisRepository;
    private final AlertRepository alertRepository;
    private final AiAudioService aiAudioService;
    private final SimpMessagingTemplate messagingTemplate;

    public HiveAnalysisService(
            HiveRepository hiveRepository,
            HiveAnalysisRepository analysisRepository,
            AlertRepository alertRepository,
            AiAudioService aiAudioService,
            SimpMessagingTemplate messagingTemplate) {
        this.hiveRepository = hiveRepository;
        this.analysisRepository = analysisRepository;
        this.alertRepository = alertRepository;
        this.aiAudioService = aiAudioService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public Map<String, Object> analyzeHiveAudio(
            Long hiveId,
            MultipartFile file) throws Exception {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Fișierul audio este gol.");
        }

        Hive hive = hiveRepository.findById(hiveId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Stupul cu ID-ul " + hiveId + " nu există."
                        )
                );

        String cnnResponse = aiAudioService.classifyHiveAudio(file);

        if (cnnResponse == null || cnnResponse.isBlank()) {
            throw new IllegalStateException(
                    "Serviciul CNN a returnat un răspuns gol."
            );
        }

        JsonNode result = new ObjectMapper().readTree(cnnResponse);
        JsonNode confidenceNode = result.get("confidence");

        if (confidenceNode == null || !confidenceNode.isNumber()) {
            throw new IllegalStateException(
                    "Răspunsul CNN nu conține confidence numeric."
            );
        }

        double confidence = confidenceNode.asDouble();

        if (confidence < 0.0 || confidence > 1.0) {
            throw new IllegalStateException(
                    "Confidence trebuie să fie între 0 și 1."
            );
        }

        // Presupune că confidence este probabilitatea clasei QUEENLESS.
        String status;
        if (confidence > 0.65) {
            status = "ORFAN";
        } else if (confidence >= 0.35) {
            status = "INCERT";
        } else {
            status = "NORMAL";
        }

        hive.setQueenStatus(status);
        hiveRepository.save(hive);

        HiveAnalysis analysis = new HiveAnalysis();
        analysis.setHive(hive);
        analysis.setStatus(status);
        analysis.setConfidence(confidence);
        analysis.setAnalyzedAt(LocalDateTime.now());
        analysisRepository.save(analysis);

        Alert createdAlert = null;

        if ("ORFAN".equals(status) || "INCERT".equals(status)) {
            var existingAlert = alertRepository
                    .findFirstByHiveIdAndAlertTypeAndResolvedFalse(
                            hiveId,
                            status
                    );

            if (existingAlert.isEmpty()) {
                Alert alert = new Alert();
                alert.setHive(hive);
                alert.setAlertType(status);
                alert.setSeverity(
                        "ORFAN".equals(status) ? "CRITICAL" : "WARNING"
                );
                alert.setResolved(false);
                alert.setCreatedAt(LocalDateTime.now());
                alert.setMessage(
                        "Analiza audio a detectat statusul "
                                + status
                                + ". Confidence: "
                                + Math.round(confidence * 100)
                                + "%."
                );

                createdAlert = alertRepository.save(alert);

                Map<String, Object> notification = new HashMap<>();
                notification.put("alertId", createdAlert.getId());
                notification.put("hiveId", hiveId);
                notification.put("status", status);
                notification.put("confidence", confidence);
                notification.put("message", createdAlert.getMessage());
                notification.put("createdAt", createdAlert.getCreatedAt().toString());

                messagingTemplate.convertAndSendToUser(
                        hive.getApiary().getUser().getEmail(),
                        "/queue/alerts",
                        (Object) notification
                );            }
        }

        return Map.of(
                "analysisId", analysis.getId(),
                "hiveId", hiveId,
                "status", status,
                "confidence", confidence,
                "alertCreated", createdAlert != null
        );
    }
}
