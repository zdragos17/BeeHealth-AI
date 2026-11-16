package com.beehealth.api.repository;

import com.beehealth.api.model.Alert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface AlertRepository extends JpaRepository<Alert, Long> {
    List<Alert> findByHiveId(Long hiveId);

    // Custom Query 2: Găsește toate alertele NEREZOLVATE dintr-o întreagă stupină (căutare prin relația Hive -> Apiary)
    @Query("SELECT a FROM Alert a WHERE a.hive.apiary.id = :apiaryId AND a.resolved = false")
    List<Alert> findUnresolvedAlertsByApiary(@Param("apiaryId") Long apiaryId);

    Optional<Alert> findFirstByHiveIdAndAlertTypeAndResolvedFalse(
            Long hiveId,
            String alertType
    );
    List<Alert> findByHiveApiaryUserEmail(String email);

    List<Alert> findByHiveIdAndHiveApiaryUserEmail(Long hiveId, String email);

    Optional<Alert> findByIdAndHiveApiaryUserEmail(Long id, String email);

}