package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.Medication;
import com.jivvon.jivvon.entities.MedicationDoseLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface MedicationDoseLogRepository extends JpaRepository<MedicationDoseLog, Long> {

    /* ----- adherence history ----- */
    List<MedicationDoseLog> findByMedicationAndTakenAtBetweenOrderByTakenAtDesc(
            Medication medication, LocalDateTime from, LocalDateTime to);

    /* ----- single medication ----- */
    List<MedicationDoseLog> findByMedicationOrderByTakenAtDesc(Medication medication);

    /* ----- cross-medication: all dose logs for a patient in date range ----- */
    @org.springframework.data.jpa.repository.Query("""
        SELECT d FROM MedicationDoseLog d JOIN FETCH d.medication
        WHERE d.medication.patient = :patient
          AND d.takenAt BETWEEN :from AND :to
        ORDER BY d.takenAt DESC
    """)
    List<MedicationDoseLog> findByPatientAndDateRange(
            @org.springframework.data.repository.query.Param("patient") com.jivvon.jivvon.entities.Patient patient,
            @org.springframework.data.repository.query.Param("from") java.time.LocalDateTime from,
            @org.springframework.data.repository.query.Param("to") java.time.LocalDateTime to);
}