package com.beehealth.api.controller;

import com.beehealth.api.model.SensorData;
import com.beehealth.api.service.SensorDataService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/sensors")
public class SensorController {

    private final SensorDataService sensorDataService;

    public SensorController(SensorDataService sensorDataService) {
        this.sensorDataService = sensorDataService;
    }

    // Nodul IoT trimite datele aici: POST http://localhost:8080/api/v1/sensors/1
    @PostMapping("/{hiveId}")
    public SensorData receiveSensorData(@PathVariable Long hiveId, @RequestBody SensorData data, Authentication authentication) {
        return sensorDataService.addSensorData(hiveId, data, authentication.getName());
    }

    // Dashboard-ul Web citește tot istoricul unui stup: GET http://localhost:8080/api/v1/sensors/hive/1
    @GetMapping("/hive/{hiveId}")
    public List<SensorData> getHistoryByHive(@PathVariable Long hiveId, Authentication authentication) {
        return sensorDataService.getSensorHistory(hiveId, authentication.getName());
    }
}
