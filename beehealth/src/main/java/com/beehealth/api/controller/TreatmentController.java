package com.beehealth.api.controller;

import com.beehealth.api.model.Treatment;
import com.beehealth.api.service.TreatmentService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/treatments")
public class TreatmentController {

    private final TreatmentService treatmentService;

    public TreatmentController(TreatmentService treatmentService) {
        this.treatmentService = treatmentService;
    }

    @GetMapping
    public List<Treatment> getAllTreatments(Authentication authentication) {
        return treatmentService.getAllTreatments(authentication.getName());
    }

    @GetMapping("/hive/{hiveId}")
    public List<Treatment> getTreatmentsByHive(@PathVariable Long hiveId, Authentication authentication) {
        return treatmentService.getTreatmentsByHive(hiveId, authentication.getName());
    }

    @PostMapping
    public Treatment createTreatment(@RequestBody Treatment treatment, Authentication authentication) {
        return treatmentService.saveTreatment(treatment, authentication.getName());
    }

    @PutMapping("/{id}")
    public Treatment updateTreatment(@PathVariable Long id, @RequestBody Treatment treatment, Authentication authentication) {
        return treatmentService.updateTreatment(id, treatment, authentication.getName());
    }

    @DeleteMapping("/{id}")
    public void deleteTreatment(@PathVariable Long id, Authentication authentication) {
        treatmentService.deleteTreatment(id, authentication.getName());
    }

    @PostMapping("/hive/{hiveId}")
    public Treatment createTreatmentForHive(@PathVariable Long hiveId, @RequestBody Treatment treatment, Authentication authentication) {
        return treatmentService.saveTreatmentWithHiveId(treatment, hiveId, authentication.getName());
    }
}
