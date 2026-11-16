package com.beehealth.api.repository;

import com.beehealth.api.model.Inspection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface InspectionRepository extends JpaRepository<Inspection, Long> {
    List<Inspection> findByHiveId(Long hiveId);
    List<Inspection> findByHiveApiaryUserEmail(String email);
    List<Inspection> findByHiveIdAndHiveApiaryUserEmail(Long hiveId, String email);
    Optional<Inspection> findByIdAndHiveApiaryUserEmail(Long id, String email);
}