package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.*;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findByPatientOrderByVisitDateDesc(Patient patient);
    
    @Query("SELECT p FROM Prescription p WHERE p.patient = :patient AND p.visitDate BETWEEN :startDate AND :endDate ORDER BY p.visitDate DESC")
    List<Prescription> findByPatientAndDateRange(
            @Param("patient") Patient patient,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
    
    @Query("select p from Prescription p where p.patient.id = :patientId and p.patient.accountHolder.email = :email order by p.id desc")
    Optional<Prescription> findTopByPatientIdAndAccountHolderEmailOrderByIdDesc(@Param("patientId") Long patientId, @Param("email") String email);

    /* ----- global search ----- */
    @Query("""
        SELECT p FROM Prescription p
        WHERE p.patient = :patient
          AND (LOWER(p.fileName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(p.clinicName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(p.doctorName) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY p.visitDate DESC
    """)
    List<Prescription> searchByPatient(@Param("patient") Patient patient,
                                       @Param("q") String query);
}
