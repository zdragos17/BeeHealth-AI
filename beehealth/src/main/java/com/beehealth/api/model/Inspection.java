package com.beehealth.api.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "inspections")
@Data
public class Inspection {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "inspection_date")
    private LocalDateTime inspectionDate = LocalDateTime.now();

    @Column(name = "queen_spotted")
    private Boolean queenSpotted;

    @Column(name = "brood_frames")
    private Integer broodFrames;

    private String notes;

    @Column(name = "health_status")
    private String healthStatus;

    @ManyToOne
    @JoinColumn(name = "hive_id", nullable = false)
    @JsonIgnore
    private Hive hive;
}