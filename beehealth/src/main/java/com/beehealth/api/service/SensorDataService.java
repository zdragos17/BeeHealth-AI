package com.beehealth.api.service;

import com.beehealth.api.model.Hive;
import com.beehealth.api.model.SensorData;
import com.beehealth.api.repository.HiveRepository;
import com.beehealth.api.repository.SensorDataRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class SensorDataService {

    private final SensorDataRepository sensorDataRepository;
    private final HiveRepository hiveRepository;

    public SensorDataService(SensorDataRepository sensorDataRepository, HiveRepository hiveRepository) {
        this.sensorDataRepository = sensorDataRepository;
        this.hiveRepository = hiveRepository;
    }

    public SensorData addSensorData(Long hiveId, SensorData data, String email) {
        Hive hive = hiveRepository.findByIdAndApiaryUserEmail(hiveId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        data.setId(null);
        data.setHive(hive); // Legăm datele meteo/audio de stupul corect
        return sensorDataRepository.save(data);
    }
    public List<SensorData> getSensorHistory(Long hiveId, String email) {
        if (hiveRepository.findByIdAndApiaryUserEmail(hiveId, email).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return sensorDataRepository.findByHiveIdAndHiveApiaryUserEmailOrderByTimestampDesc(hiveId, email);
    }
    public Double getAverageTemperature(Long hiveId, int hours, String email) {
        int safeHours = Math.max(1, hours);
        java.time.LocalDateTime startDate = java.time.LocalDateTime.now().minusHours(safeHours);
        Double avg = sensorDataRepository.getAverageTemperatureForHiveSince(hiveId, email, startDate);
        return avg != null ? Math.round(avg * 100.0) / 100.0 : null;
    }
}
