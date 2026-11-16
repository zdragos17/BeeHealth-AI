package com.beehealth.api.repository;

import com.beehealth.api.model.Hive;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HiveRepository extends JpaRepository<Hive, Long> {

    List<Hive> findByApiaryId(Long apiaryId);

    List<Hive> findByApiaryUserEmail(String email);

    List<Hive> findByApiaryIdAndApiaryUserEmail(Long apiaryId, String email);

    Optional<Hive> findByIdAndApiaryUserEmail(Long id, String email);

    long countByQueenStatus(String queenStatus);

    long countByApiaryUserEmail(String email);

    long countByQueenStatusAndApiaryUserEmail(String queenStatus, String email);
}