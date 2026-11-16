package com.beehealth.api.service;

import com.beehealth.api.model.Alert;
import com.beehealth.api.repository.AlertRepository;
import com.beehealth.api.service.HiveService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AlertService {
    private final AlertRepository repository;
    private final HiveService hiveService;

    public AlertService(AlertRepository repository, HiveService hiveService) {
        this.repository = repository;
        this.hiveService = hiveService;
    }

    public List<Alert> getAllAlerts(String email) {
        return repository.findByHiveApiaryUserEmail(email);
    }

    public List<Alert> getAlertsByHive(Long hiveId, String email) {
        hiveService.getHiveForUser(hiveId, email);
        return repository.findByHiveIdAndHiveApiaryUserEmail(hiveId, email);
    }

    public Alert createAlert(Alert request, String email) {
        if (request.getHive() == null || request.getHive().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trebuie selectat un stup.");
        }
        Alert alert = new Alert();
        alert.setAlertType(request.getAlertType());
        alert.setMessage(request.getMessage());
        alert.setSeverity(request.getSeverity());
        alert.setResolved(request.getResolved());
        if (request.getCreatedAt() != null) {
            alert.setCreatedAt(request.getCreatedAt());
        } else {
            alert.setCreatedAt(LocalDateTime.now());
        }
        alert.setHive(hiveService.getHiveForUser(request.getHive().getId(), email));
        return repository.save(alert);
    }

    public Alert updateAlert(Long id, Alert request, String email) {
        Alert existing = repository.findByIdAndHiveApiaryUserEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        existing.setAlertType(request.getAlertType());
        existing.setMessage(request.getMessage());
        existing.setSeverity(request.getSeverity());
        existing.setResolved(request.getResolved());
        return repository.save(existing);
    }

    public void deleteAlert(Long id, String email) {
        Alert existing = repository.findByIdAndHiveApiaryUserEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        repository.delete(existing);
    }
}
