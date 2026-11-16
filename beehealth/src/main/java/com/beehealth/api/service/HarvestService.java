package com.beehealth.api.service;

import com.beehealth.api.model.Harvest;
import com.beehealth.api.model.Hive;
import com.beehealth.api.repository.HarvestRepository;
import com.beehealth.api.repository.ApiaryRepository;
import com.beehealth.api.repository.HiveRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class HarvestService {

    private final HarvestRepository harvestRepository;
    private final HiveRepository hiveRepository;
    private final ApiaryRepository apiaryRepository;

    public HarvestService(HarvestRepository harvestRepository, HiveRepository hiveRepository, ApiaryRepository apiaryRepository) {
        this.harvestRepository = harvestRepository;
        this.hiveRepository = hiveRepository;
        this.apiaryRepository = apiaryRepository;
    }

    // 1. Extrage recoltele pentru un stup (folosit in HiveDetails.jsx)
    public List<Harvest> getHarvestsByHive(Long hiveId, String email) {
        requireOwnedHive(hiveId, email);
        return harvestRepository.findByHiveIdAndHiveApiaryUserEmail(hiveId, email);
    }

    // 2. Salvează recolta sigur, luând ID-ul stupului din URL
    public Harvest saveHarvestWithHiveId(Harvest harvest, Long hiveId, String email) {
        Hive existingHive = requireOwnedHive(hiveId, email);

        harvest.setId(null);
        harvest.setHive(existingHive);

        if (harvest.getHarvestDate() == null) {
            harvest.setHarvestDate(LocalDateTime.now());
        }

        return harvestRepository.save(harvest);
    }

    // 3. Metoda care apelează acel Custom Query al tău pt cerințele proiectului
    public Double getTotalHarvestForApiary(Long apiaryId, Integer year, String email) {
        apiaryRepository.findByIdAndUserEmail(apiaryId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        Double total = harvestRepository.calculateTotalHarvestForApiaryInYear(apiaryId, year);
        return total != null ? total : 0.0; // Evită erorile dacă nu există nicio recoltă în acel an
    }

    private Hive requireOwnedHive(Long hiveId, String email) {
        return hiveRepository.findByIdAndApiaryUserEmail(hiveId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
