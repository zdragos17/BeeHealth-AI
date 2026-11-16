package com.beehealth.api.repository;

import com.beehealth.api.model.HiveAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HiveAnalysisRepository
        extends JpaRepository<HiveAnalysis, Long> {

    List<HiveAnalysis> findByHiveIdOrderByAnalyzedAtDesc(Long hiveId);
}