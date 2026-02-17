package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.InsuranceCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface InsuranceCardRepository extends JpaRepository<InsuranceCard, Long> {
    List<InsuranceCard> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    List<InsuranceCard> findByPatientIdAndProviderNameContainingIgnoreCase(Long patientId, String providerName);

    @Query("SELECT i FROM InsuranceCard i WHERE i.patientId = :patientId AND i.validFrom BETWEEN :startDate AND :endDate ORDER BY i.validFrom DESC")
    List<InsuranceCard> findByPatientIdAndDateRange(@Param("patientId") Long patientId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}
