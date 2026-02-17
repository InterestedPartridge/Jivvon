package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.VaccinationRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface VaccinationRecordRepository extends JpaRepository<VaccinationRecord, Long> {
    List<VaccinationRecord> findByPatientIdOrderByVaccinationDateDesc(Long patientId);
    List<VaccinationRecord> findByPatientIdAndVaccineNameContainingIgnoreCase(Long patientId, String vaccineName);

    @Query("SELECT v FROM VaccinationRecord v WHERE v.patientId = :patientId AND v.vaccinationDate BETWEEN :startDate AND :endDate ORDER BY v.vaccinationDate DESC")
    List<VaccinationRecord> findByPatientIdAndDateRange(@Param("patientId") Long patientId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    /* ----- global search ----- */
    @Query("""
        SELECT v FROM VaccinationRecord v
        WHERE v.patientId = :patientId
          AND (LOWER(v.vaccineName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(v.administeredBy) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(v.clinicName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(v.notes) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY v.vaccinationDate DESC
    """)
    List<VaccinationRecord> searchByPatientId(@Param("patientId") Long patientId,
                                              @Param("q") String query);
}
