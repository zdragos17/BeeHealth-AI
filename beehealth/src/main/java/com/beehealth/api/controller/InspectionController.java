package com.beehealth.api.controller;

import com.beehealth.api.model.Inspection;
import com.beehealth.api.service.InspectionService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/v1/inspections")
public class InspectionController {

    private final InspectionService inspectionService;

    public InspectionController(InspectionService inspectionService) {
        this.inspectionService = inspectionService;
    }

    @GetMapping
    public List<Inspection> getAllInspections(Authentication authentication) {
        return inspectionService.getAllInspections(authentication.getName());
    }

    @GetMapping("/hive/{hiveId}")
    public List<Inspection> getInspectionsByHive(@PathVariable Long hiveId, Authentication authentication) {
        return inspectionService.getInspectionsByHive(hiveId, authentication.getName());
    }

    @PostMapping
    public Inspection createInspection(@RequestBody Inspection inspection, Authentication authentication) {
        return inspectionService.saveInspection(inspection, authentication.getName());
    }

    @PutMapping("/{id}")
    public Inspection updateInspection(@PathVariable Long id, @RequestBody Inspection inspection, Authentication authentication) {
        return inspectionService.updateInspection(id, inspection, authentication.getName());
    }

    @DeleteMapping("/{id}")
    public void deleteInspection(@PathVariable Long id, Authentication authentication) {
        inspectionService.deleteInspection(id, authentication.getName());
    }

    @PostMapping("/hive/{hiveId}")
    public Inspection createInspectionForHive(@PathVariable Long hiveId, @RequestBody Inspection inspection, Authentication authentication) {
        return inspectionService.saveInspectionWithHiveId(inspection, hiveId, authentication.getName());
    }
}
