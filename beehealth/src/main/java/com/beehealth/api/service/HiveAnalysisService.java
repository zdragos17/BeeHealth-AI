package com.beehealth.api.service;

import com.beehealth.api.model.Alert;
import com.beehealth.api.model.Hive;
import com.beehealth.api.model.HiveAnalysis;
import com.beehealth.api.repository.AlertRepository;
import com.beehealth.api.repository.HiveAnalysisRepository;
import com.beehealth.api.repository.HiveRepository;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

@Service
public class HiveAnalysisService {

    private static final DateTimeFormatter EMAIL_DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm:ss");

    private final HiveRepository hiveRepository;
    private final HiveAnalysisRepository analysisRepository;
    private final AlertRepository alertRepository;
    private final AiAudioService aiAudioService;
    private final SimpMessagingTemplate messagingTemplate;
    private final JavaMailSender mailSender;

    public HiveAnalysisService(
            HiveRepository hiveRepository,
            HiveAnalysisRepository analysisRepository,
            AlertRepository alertRepository,
            AiAudioService aiAudioService,
            SimpMessagingTemplate messagingTemplate,
            JavaMailSender mailSender) {
        this.hiveRepository = hiveRepository;
        this.analysisRepository = analysisRepository;
        this.alertRepository = alertRepository;
        this.aiAudioService = aiAudioService;
        this.messagingTemplate = messagingTemplate;
        this.mailSender = mailSender;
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

        String hiveLabel = (hive.getIdentifier() != null && !hive.getIdentifier().isBlank())
                ? hive.getIdentifier()
                : "Stup #" + hiveId;
        LocalDateTime analyzedAt = LocalDateTime.now();

        hive.setQueenStatus(status);
        hiveRepository.save(hive);

        HiveAnalysis analysis = new HiveAnalysis();
        analysis.setHive(hive);
        analysis.setStatus(status);
        analysis.setConfidence(confidence);
        analysis.setAnalyzedAt(analyzedAt);
        analysisRepository.save(analysis);

        Alert createdAlert = null;
        String userEmail = hive.getApiary().getUser().getEmail();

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
                alert.setCreatedAt(analyzedAt);
                alert.setMessage(
                        "Analiza audio pentru "
                                + hiveLabel
                                + " a detectat statusul "
                                + status
                                + ". Confidence: "
                                + Math.round(confidence * 100)
                                + "%."
                );

                createdAlert = alertRepository.save(alert);

                Map<String, Object> notification = new HashMap<>();
                notification.put("alertId", createdAlert.getId());
                notification.put("hiveId", hiveId);
                notification.put("hiveLabel", hiveLabel);
                notification.put("status", status);
                notification.put("confidence", confidence);
                notification.put("message", createdAlert.getMessage());
                notification.put("createdAt", createdAlert.getCreatedAt().toString());

                System.out.println("[WS DEBUG] Alertă trimisă către: " + userEmail + " | " + hiveLabel);
                messagingTemplate.convertAndSendToUser(
                        userEmail,
                        "/queue/alerts",
                        (Object) notification
                );
            }
        }

        // Actualizează statusul stupului live în UI indiferent de deduplicare
        Map<String, Object> hiveUpdate = new HashMap<>();
        hiveUpdate.put("hiveId", hiveId);
        hiveUpdate.put("hiveLabel", hiveLabel);
        hiveUpdate.put("status", status);
        hiveUpdate.put("confidence", confidence);
        hiveUpdate.put("analyzedAt", analyzedAt.toString());
        hiveUpdate.put("alertCreated", createdAlert != null);

        System.out.println("[WS DEBUG] Update stup trimis către: " + userEmail + " | " + hiveLabel + " -> " + status);
        messagingTemplate.convertAndSendToUser(
                userEmail,
                "/queue/hive-updates",
                (Object) hiveUpdate
        );

        sendAnalysisEmail(
                userEmail,
                hiveLabel,
                status,
                confidence,
                analyzedAt,
                createdAlert != null
        );

        return Map.of(
                "analysisId", analysis.getId(),
                "hiveId", hiveId,
                "hiveLabel", hiveLabel,
                "status", status,
                "confidence", confidence,
                "alertCreated", createdAlert != null
        );
    }

    private void sendAnalysisEmail(
            String toEmail,
            String hiveLabel,
            String status,
            double confidence,
            LocalDateTime analyzedAt,
            boolean newAlertCreated) {
        if (toEmail == null || toEmail.isBlank()) {
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom("noreply@beehealth.local");
            message.setTo(toEmail);

            String prefix = "ORFAN".equals(status)
                    ? "[CRITIC] "
                    : "INCERT".equals(status) ? "[ATENȚIE] " : "[INFO] ";
            message.setSubject(prefix + "Analiză audio " + hiveLabel + " - " + status);

            String alertNote;
            if (newAlertCreated) {
                alertNote = "A fost creată o alertă nouă în aplicație.";
            } else if ("NORMAL".equals(status)) {
                alertNote = "Stupul este normal. Nu a fost generată nicio alertă.";
            } else {
                alertNote = "Există deja o alertă activă nerezolvată pentru statusul "
                        + status + " pe " + hiveLabel + ".";
            }

            message.setText(
                    "Salut,\n\n"
                            + "Raspberry Pi a trimis o nouă analiză audio pentru " + hiveLabel + ".\n\n"
                            + "Status: " + status + "\n"
                            + "Probabilitate ORFAN (confidence): " + Math.round(confidence * 100) + "%\n"
                            + "Data și ora: " + analyzedAt.format(EMAIL_DATE_FORMAT) + "\n\n"
                            + alertNote + "\n\n"
                            + "-- BeeHealth AI"
            );

            mailSender.send(message);
        } catch (Exception e) {
            System.err.println("[MAIL ERROR] Nu s-a putut trimite emailul de analiză: " + e.getMessage());
        }
    }
}