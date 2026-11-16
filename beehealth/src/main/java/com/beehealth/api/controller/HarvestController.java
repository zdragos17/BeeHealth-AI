package com.beehealth.api.controller;

import com.beehealth.api.model.Harvest;
import com.beehealth.api.service.HarvestService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/harvests")
public class HarvestController {

    private final HarvestService harvestService;

    public HarvestController(HarvestService harvestService) {
        this.harvestService = harvestService;
    }

    // GET: /api/v1/harvests/hive/5
    @GetMapping("/hive/{hiveId}")
    public List<Harvest> getHarvestsByHive(@PathVariable Long hiveId, Authentication authentication) {
        return harvestService.getHarvestsByHive(hiveId, authentication.getName());
    }

    // POST: /api/v1/harvests/hive/5
    @PostMapping("/hive/{hiveId}")
    public Harvest createHarvestForHive(@PathVariable Long hiveId, @RequestBody Harvest harvest, Authentication authentication) {
        return harvestService.saveHarvestWithHiveId(harvest, hiveId, authentication.getName());
    }

    // GET: /api/v1/harvests/apiary/1/total/2026 (Endpoint special pentru acel query custom!)
    @GetMapping("/apiary/{apiaryId}/total/{year}")
    public Double getTotalHarvestForApiary(@PathVariable Long apiaryId, @PathVariable Integer year, Authentication authentication) {
        return harvestService.getTotalHarvestForApiary(apiaryId, year, authentication.getName());
    }
}
