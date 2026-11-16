package com.beehealth.api.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "harvests")
@Data
public class Harvest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "harvest_date")
    private LocalDateTime harvestDate;

    @Column(name = "product_type")
    private String productType; // ex: "Miere Salcâm"

    @Column(name = "quantity_kg")
    private Double quantityKg;

    @Column(name = "quality_notes")
    private String qualityNotes;

    @ManyToOne
    @JoinColumn(name = "hive_id", nullable = false)
    @JsonIgnore
    private Hive hive;
}