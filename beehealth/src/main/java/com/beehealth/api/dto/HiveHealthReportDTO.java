package com.beehealth.api.dto;

import lombok.Data;
import java.util.List;

@Data
public class HiveHealthReportDTO {
    private Long hiveId;
    private Double currentTemperature;
    private Double currentHumidity;
    private String aiQueenStatus;
    private Double averageTempLast7Days;
    private long activeAlertsCount;
    private String lastInspectionHealth;
}