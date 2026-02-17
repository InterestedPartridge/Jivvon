package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.VitalSign;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface VitalSignRepository extends JpaRepository<VitalSign, Long> {

    List<VitalSign> findByPatientIdOrderByRecordedAtDesc(Long patientId);

    List<VitalSign> findByPatientIdAndVitalTypeOrderByRecordedAtDesc(Long patientId, VitalSign.VitalType vitalType);

    @Query("SELECT v FROM VitalSign v WHERE v.patientId = :patientId AND v.recordedAt BETWEEN :startDate AND :endDate ORDER BY v.recordedAt DESC")
    List<VitalSign> findByPatientIdAndDateRange(
            @Param("patientId") Long patientId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    @Query(value = "SELECT DISTINCT ON (vital_type) * FROM vital_signs WHERE patient_id = :patientId ORDER BY vital_type, recorded_at DESC", nativeQuery = true)
    List<VitalSign> findLatestVitalsByPatientId(@Param("patientId") Long patientId);

    Optional<VitalSign> findFirstByPatientIdAndVitalTypeOrderByRecordedAtDesc(Long patientId, VitalSign.VitalType vitalType);

    /* ----- global search ----- */
    @Query("""
        SELECT v FROM VitalSign v
        WHERE v.patientId = :patientId
          AND (LOWER(CAST(v.vitalType AS string)) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(v.notes) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(v.value) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY v.recordedAt DESC
    """)
    List<VitalSign> searchByPatientId(@Param("patientId") Long patientId,
                                      @Param("q") String query);
}
