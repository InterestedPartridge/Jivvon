package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.LabReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LabReportRepository extends JpaRepository<LabReport, Long> {

    List<LabReport> findByPatientIdOrderByTestDateDesc(Long patientId);

    List<LabReport> findByPatientIdAndCategoryOrderByTestDateDesc(Long patientId, LabReport.ReportCategory category);

    List<LabReport> findByPatientIdAndStatusOrderByTestDateDesc(Long patientId, LabReport.ReportStatus status);

    @Query("SELECT l FROM LabReport l WHERE l.patientId = :patientId AND l.testDate BETWEEN :startDate AND :endDate ORDER BY l.testDate DESC")
    List<LabReport> findByPatientIdAndDateRange(
            @Param("patientId") Long patientId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    Long countByPatientId(Long patientId);

    /* ----- global search ----- */
    @Query("""
        SELECT l FROM LabReport l
        WHERE l.patientId = :patientId
          AND (LOWER(l.reportName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(l.labName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(l.doctorName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(l.notes) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY l.testDate DESC
    """)
    List<LabReport> searchByPatientId(@Param("patientId") Long patientId,
                                      @Param("q") String query);
}
