package com.beehealth.api.model;

import jakarta.persistence.*;
import lombok.Data;
import com.fasterxml.jackson.annotation.JsonProperty; // Am schimbat importul

@Entity
@Table(name = "hives")
@Data
public class Hive {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String identifier; // ex: "Stupul 1"

    @Column(name = "queen_status")
    private String queenStatus; // ex: "OK", "ORFAN", "NECUNOSCUT"

    // Permitem scrierea (din React în Java) dar blocăm citirea (din Java în React) pentru a evita buclele
    @ManyToOne
    @JoinColumn(name = "apiary_id", nullable = false)
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private Apiary apiary;

    @Column(name = "raspberry_connected", nullable = false)
    private boolean raspberryConnected = false;
}