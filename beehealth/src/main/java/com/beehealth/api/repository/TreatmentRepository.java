package com.beehealth.api.repository;

import com.beehealth.api.model.Inspection;
import com.beehealth.api.model.Treatment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface TreatmentRepository extends JpaRepository<Treatment, Long> {
    List<Treatment> findByHiveId(Long hiveId);
    List<Treatment> findByHiveApiaryUserEmail(String email);
    List<Treatment> findByHiveIdAndHiveApiaryUserEmail(Long hiveId, String email);
    Optional<Treatment> findByIdAndHiveApiaryUserEmail(Long id, String email);
}