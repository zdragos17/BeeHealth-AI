package com.beehealth.api.repository;

import com.beehealth.api.model.SensorData;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface SensorDataRepository extends JpaRepository<SensorData, Long> {
    List<SensorData> findByHiveApiaryUserEmail(String email);
    List<SensorData> findByHiveIdAndHiveApiaryUserEmail(Long hiveId, String email);
    List<SensorData> findByHiveIdAndHiveApiaryUserEmailOrderByTimestampDesc(Long hiveId, String email);
    Optional<SensorData> findByIdAndHiveApiaryUserEmail(Long id, String email);
    // Extrage ultima citire pentru un stup
    Optional<SensorData> findTopByHiveIdAndHiveApiaryUserEmailOrderByTimestampDesc(
            Long hiveId,
            String email
    );

    // Calculează media doar pentru stupul proprietarului autentificat.
    @Query("""
       SELECT AVG(s.temperature)
       FROM SensorData s
       WHERE s.hive.id = :hiveId
         AND s.hive.apiary.user.email = :email
         AND s.timestamp >= :startDate
       """)
    Double getAverageTemperatureForHiveSince(
            @Param("hiveId") Long hiveId,
            @Param("email") String email,
            @Param("startDate") LocalDateTime startDate
    );}
