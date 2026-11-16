package com.beehealth.api.service;

import com.beehealth.api.model.Hive;
import com.beehealth.api.model.Treatment;
import com.beehealth.api.repository.HiveRepository;
import com.beehealth.api.repository.TreatmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class TreatmentService {

    private final TreatmentRepository treatmentRepository;
    private final HiveRepository hiveRepository;

    public TreatmentService(TreatmentRepository treatmentRepository, HiveRepository hiveRepository) {
        this.treatmentRepository = treatmentRepository;
        this.hiveRepository = hiveRepository;
    }

    public List<Treatment> getAllTreatments(String email) {
        return treatmentRepository.findByHiveApiaryUserEmail(email);
    }

    public List<Treatment> getTreatmentsByHive(Long hiveId, String email) {
        requireOwnedHive(hiveId, email);
        return treatmentRepository.findByHiveIdAndHiveApiaryUserEmail(hiveId, email);
    }

    public Treatment saveTreatment(Treatment treatment, String email) {
        if (treatment.getHive() == null || treatment.getHive().getId() == null) {
            throw new RuntimeException("Eroare: Stupul nu este specificat pentru acest tratament!");
        }

        Long hiveId = treatment.getHive().getId();
        Hive existingHive = requireOwnedHive(hiveId, email);

        treatment.setId(null);
        treatment.setHive(existingHive);

        if (treatment.getApplicationDate() == null) {
            treatment.setApplicationDate(LocalDateTime.now());
        }

        return treatmentRepository.save(treatment);
    }

    public Treatment updateTreatment(Long id, Treatment request, String email) {
        Treatment existing = treatmentRepository.findByIdAndHiveApiaryUserEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        existing.setTreatmentName(request.getTreatmentName());
        existing.setDiseaseTarget(request.getDiseaseTarget());
        existing.setApplicationDate(request.getApplicationDate());
        existing.setDosage(request.getDosage());
        return treatmentRepository.save(existing);
    }

    public void deleteTreatment(Long id, String email) {
        Treatment existing = treatmentRepository.findByIdAndHiveApiaryUserEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        treatmentRepository.delete(existing);
    }

    public Treatment saveTreatmentWithHiveId(Treatment treatment, Long hiveId, String email) {
        Hive existingHive = requireOwnedHive(hiveId, email);

        treatment.setId(null);
        treatment.setHive(existingHive);

        if (treatment.getApplicationDate() == null) {
            treatment.setApplicationDate(LocalDateTime.now());
        }

        return treatmentRepository.save(treatment);
    }

    private Hive requireOwnedHive(Long hiveId, String email) {
        return hiveRepository.findByIdAndApiaryUserEmail(hiveId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
