package com.beehealth.api.service;

import com.beehealth.api.model.Hive;
import com.beehealth.api.repository.ApiaryRepository;
import com.beehealth.api.repository.HiveRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class HiveService {

    private final HiveRepository hiveRepository;
    private final ApiaryRepository apiaryRepository;

    public HiveService(
            HiveRepository hiveRepository,
            ApiaryRepository apiaryRepository) {
        this.hiveRepository = hiveRepository;
        this.apiaryRepository = apiaryRepository;
    }

    public List<Hive> getMyHives(String email) {
        return hiveRepository.findByApiaryUserEmail(email);
    }

    public List<Hive> getMyHivesByApiary(Long apiaryId, String email) {
        return hiveRepository
                .findByApiaryIdAndApiaryUserEmail(apiaryId, email);
    }

    public Hive createHive(Hive request, String email) {
        if (request.getApiary() == null
                || request.getApiary().getId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trebuie selectată o stupină."
            );
        }

        var apiary = apiaryRepository
                .findByIdAndUserEmail(request.getApiary().getId(), email)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND)
                );

        Hive hive = new Hive();
        hive.setIdentifier(request.getIdentifier());
        hive.setQueenStatus(request.getQueenStatus());
        hive.setApiary(apiary);

        return hiveRepository.save(hive);
    }

    public Hive updateHive(Long hiveId, Hive request, String email) {
        if (request.getIdentifier() == null || request.getIdentifier().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identificatorul stupului este obligatoriu."
            );
        }

        Hive existing = getHiveForUser(hiveId, email);
        existing.setIdentifier(request.getIdentifier().trim());
        existing.setQueenStatus(request.getQueenStatus());

        return hiveRepository.save(existing);
    }

    public void deleteHive(Long hiveId, String email) {
        Hive existing = getHiveForUser(hiveId, email);

        try {
            hiveRepository.delete(existing);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Stupul are date asociate și nu poate fi șters."
            );
        }
    }

    public Hive getHiveForUser(Long hiveId, String email) {
        return hiveRepository.findByIdAndApiaryUserEmail(hiveId, email)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND)
                );
    }
    public void setRaspberryConnection(Long targetHiveId, String email) {
        List<Hive> userHives = getMyHives(email);
        for (Hive h : userHives) {
            h.setRaspberryConnected(h.getId().equals(targetHiveId));
        }
        hiveRepository.saveAll(userHives);
    }
}
