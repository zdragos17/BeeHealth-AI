package com.beehealth.api.controller;

import com.beehealth.api.model.Alert;
import com.beehealth.api.service.AlertService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/alerts")
public class AlertController {

    private final AlertService alertService;

    public AlertController(AlertService alertService) {
        this.alertService = alertService;
    }

    // Cand cineva acceseaza GET http://localhost:8080/api/v1/alerts
    @GetMapping
    public List<Alert> getAllAlerts(Authentication authentication) {
        return alertService.getAllAlerts(authentication.getName());
    }

    // Cand cineva acceseaza GET http://localhost:8080/api/v1/alerts/hive/1
    @GetMapping("/hive/{hiveId}")
    public List<Alert> getAlertsByHive(@PathVariable Long hiveId, Authentication authentication) {
        return alertService.getAlertsByHive(hiveId, authentication.getName());
    }

    // Cand cineva acceseaza POST http://localhost:8080/api/v1/alerts
    @PostMapping
    public Alert createAlert(@RequestBody Alert alert, Authentication authentication) {
        return alertService.createAlert(alert, authentication.getName());
    }

    // Cand cineva acceseaza PUT http://localhost:8080/api/v1/alerts/1
    @PutMapping("/{id}")
    public Alert updateAlert(@PathVariable Long id, @RequestBody Alert alert, Authentication authentication) {
        return alertService.updateAlert(id, alert, authentication.getName());
    }

    // Cand cineva acceseaza DELETE http://localhost:8080/api/v1/alerts/1
    @DeleteMapping("/{id}")
    public void deleteAlert(@PathVariable Long id, Authentication authentication) {
        alertService.deleteAlert(id, authentication.getName());
    }
}
