package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.DischargeSummary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface DischargeSummaryRepository extends JpaRepository<DischargeSummary, Long> {
    List<DischargeSummary> findByPatientIdOrderByDischargeDateDesc(Long patientId);
    List<DischargeSummary> findByPatientIdAndHospitalNameContainingIgnoreCase(Long patientId, String hospitalName);

    @Query("SELECT d FROM DischargeSummary d WHERE d.patientId = :patientId AND d.dischargeDate BETWEEN :startDate AND :endDate ORDER BY d.dischargeDate DESC")
    List<DischargeSummary> findByPatientIdAndDateRange(@Param("patientId") Long patientId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}
