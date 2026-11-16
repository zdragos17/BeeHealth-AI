package com.beehealth.api.service;

import com.beehealth.api.model.Hive;
import com.beehealth.api.model.Inspection;
import com.beehealth.api.repository.HiveRepository;
import com.beehealth.api.repository.InspectionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional; // Adaugă acest import!
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InspectionService {

    private final InspectionRepository inspectionRepository;
    private final HiveRepository hiveRepository;

    public InspectionService(InspectionRepository inspectionRepository, HiveRepository hiveRepository) {
        this.inspectionRepository = inspectionRepository;
        this.hiveRepository = hiveRepository;
    }

    public List<Inspection> getAllInspections(String email) {
        return inspectionRepository.findByHiveApiaryUserEmail(email);
    }

    public List<Inspection> getInspectionsByHive(Long hiveId, String email) {
        requireOwnedHive(hiveId, email);
        return inspectionRepository.findByHiveIdAndHiveApiaryUserEmail(hiveId, email);
    }

    // Am adăugat @Transactional ca să ne asigurăm că inspecția și actualizarea stupului se fac simultan (dacă pică una, pică ambele)
    @Transactional
    public Inspection saveInspectionWithHiveId(Inspection inspection, Long hiveId, String email) {
        Hive existingHive = requireOwnedHive(hiveId, email);

        // === LOGICA NOUĂ DE ACTUALIZARE A STĂRII STUPULUI ===
        // Dacă matca a fost văzută (true), stupul trece în NORMAL. Dacă nu (false), trece în ORFAN.
        if (Boolean.TRUE.equals(inspection.getQueenSpotted())) {
            existingHive.setQueenStatus("NORMAL");
        } else {
            existingHive.setQueenStatus("ORFAN");
        }

        hiveRepository.save(existingHive);



        inspection.setHive(existingHive);
        inspection.setId(null);

        if (inspection.getInspectionDate() == null) {
            inspection.setInspectionDate(LocalDateTime.now());
        }

        return inspectionRepository.save(inspection);
    }

    // Metoda veche (opțional, o poți șterge dacă folosești doar rutele cu /hive/{id})
    @Transactional
    public Inspection saveInspection(Inspection inspection, String email) {
        if (inspection.getHive() == null || inspection.getHive().getId() == null) {
            throw new RuntimeException("Eroare: Stupul nu este specificat!");
        }
        return saveInspectionWithHiveId(inspection, inspection.getHive().getId(), email);
    }

    @Transactional
    public Inspection updateInspection(Long id, Inspection request, String email) {
        Inspection existing = inspectionRepository.findByIdAndHiveApiaryUserEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        existing.setInspectionDate(request.getInspectionDate());
        existing.setQueenSpotted(request.getQueenSpotted());
        existing.setBroodFrames(request.getBroodFrames());
        existing.setNotes(request.getNotes());
        existing.setHealthStatus(request.getHealthStatus());
        return inspectionRepository.save(existing);
    }

    public void deleteInspection(Long id, String email) {
        Inspection existing = inspectionRepository.findByIdAndHiveApiaryUserEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        inspectionRepository.delete(existing);
    }

    private Hive requireOwnedHive(Long hiveId, String email) {
        return hiveRepository.findByIdAndApiaryUserEmail(hiveId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
