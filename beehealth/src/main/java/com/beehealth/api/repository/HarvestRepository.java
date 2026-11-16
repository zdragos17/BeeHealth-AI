package com.beehealth.api.repository;

import com.beehealth.api.model.Harvest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface HarvestRepository extends JpaRepository<Harvest, Long> {
    List<Harvest> findByHiveId(Long hiveId);
    List<Harvest> findByHiveApiaryUserEmail(String email);
    List<Harvest> findByHiveIdAndHiveApiaryUserEmail(Long hiveId, String email);
    Optional<Harvest> findByIdAndHiveApiaryUserEmail(Long id, String email);

    // Custom Query 3: Calculează cantitatea totală de miere extrasă dintr-o stupină într-un anumit an
    @Query("SELECT SUM(h.quantityKg) FROM Harvest h WHERE h.hive.apiary.id = :apiaryId AND YEAR(h.harvestDate) = :year")
    Double calculateTotalHarvestForApiaryInYear(@Param("apiaryId") Long apiaryId, @Param("year") Integer year);
}