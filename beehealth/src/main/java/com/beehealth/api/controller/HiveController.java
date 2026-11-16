package com.beehealth.api.controller;

import com.beehealth.api.model.Hive;
import com.beehealth.api.service.AiAudioService;
import com.beehealth.api.service.HiveAnalysisService;
import com.beehealth.api.service.HiveService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/hives")
public class HiveController {

    private final HiveService hiveService;
    private final AiAudioService aiAudioService;
    private final HiveAnalysisService hiveAnalysisService;
    private final java.util.Map<Long, Boolean> pendingRecordings = new java.util.concurrent.ConcurrentHashMap<>();

    public HiveController(
            HiveService hiveService,
            AiAudioService aiAudioService,
            HiveAnalysisService hiveAnalysisService) {
        this.hiveService = hiveService;
        this.aiAudioService = aiAudioService;
        this.hiveAnalysisService = hiveAnalysisService;
    }

    @GetMapping
    public List<Hive> getMyHives(Authentication authentication) {
        return hiveService.getMyHives(authentication.getName());
    }

    @GetMapping("/apiary/{apiaryId}")
    public List<Hive> getMyHivesByApiary(
            @PathVariable Long apiaryId,
            Authentication authentication) {
        return hiveService.getMyHivesByApiary(
                apiaryId,
                authentication.getName()
        );
    }

    @PostMapping
    public Hive createHive(
            @RequestBody Hive hive,
            Authentication authentication) {
        return hiveService.createHive(hive, authentication.getName());
    }

    @PutMapping("/{id}")
    public Hive updateHive(
            @PathVariable Long id,
            @RequestBody Hive hive,
            Authentication authentication) {
        return hiveService.updateHive(id, hive, authentication.getName());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteHive(
            @PathVariable Long id,
            Authentication authentication) {
        hiveService.deleteHive(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/analyze-quick")
    public ResponseEntity<?> analyzeQuickAudio(
            @RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Fișierul audio este gol."));
        }

        try {
            return ResponseEntity.ok(
                    aiAudioService.classifyHiveAudio(file)
            );
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "error",
                            "Analiza audio nu a putut fi procesată."
                    ));
        }
    }

    @PostMapping("/{id}/analyze-audio")
    public ResponseEntity<?> analyzeAndLinkToHive(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        // Întâi verificăm că stupul aparține utilizatorului conectat.
        hiveService.getHiveForUser(id, authentication.getName());

        try {
            return ResponseEntity.ok(
                    hiveAnalysisService.analyzeHiveAudio(id, file)
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(Map.of(
                            "error",
                            "Analiza audio nu a putut fi procesată."
                    ));
        }
    }
    @PostMapping("/{id}/link-hardware")
    public ResponseEntity<?> linkRaspberryPi(@PathVariable Long id, Authentication authentication) {
        hiveService.setRaspberryConnection(id, authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Raspberry Pi asociat cu succes.", "hiveId", id));
    }
    @PostMapping("/{id}/trigger-pi-record")
    public ResponseEntity<?> triggerPiRecord(@PathVariable Long id, Authentication authentication) {
        Hive hive = hiveService.getHiveForUser(id, authentication.getName());
        if (!hive.isRaspberryConnected()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Stupul nu are Raspberry Pi conectat."));
        }
        pendingRecordings.put(id, true);
        return ResponseEntity.ok(Map.of("status", "RECORDING_REQUESTED", "hiveId", id));
    }


    @GetMapping("/{id}/check-pi-command")
    public Map<String, Boolean> checkPiCommand(@PathVariable Long id, Authentication authentication) {
        hiveService.getHiveForUser(id, authentication.getName());
        boolean shouldRecord = Boolean.TRUE.equals(pendingRecordings.remove(id));
        return Map.of("record", shouldRecord);
    }
}
