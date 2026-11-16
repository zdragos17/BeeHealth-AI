package com.beehealth.api.repository;

import com.beehealth.api.model.Apiary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApiaryRepository extends JpaRepository<Apiary, Long> {

    List<Apiary> findByUserId(Long userId);

    List<Apiary> findByUserEmail(String email);

    Optional<Apiary> findByIdAndUserEmail(Long id, String email);

    long countByUserEmail(String email);
}