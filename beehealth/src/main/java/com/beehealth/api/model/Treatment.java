package com.beehealth.api.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "treatments")
@Data
public class Treatment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "treatment_name")
    private String treatmentName;

    @Column(name = "disease_target")
    private String diseaseTarget;

    @Column(name = "application_date")
    private LocalDateTime applicationDate;

    private String dosage;

    @ManyToOne
    @JoinColumn(name = "hive_id", nullable = false)
    @JsonIgnore
    private Hive hive;

}