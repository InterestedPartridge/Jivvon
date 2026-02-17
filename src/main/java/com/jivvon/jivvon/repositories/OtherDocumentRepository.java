package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.OtherDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface OtherDocumentRepository extends JpaRepository<OtherDocument, Long> {
    List<OtherDocument> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    List<OtherDocument> findByPatientIdAndDocumentNameContainingIgnoreCase(Long patientId, String documentName);

    @Query("SELECT o FROM OtherDocument o WHERE o.patientId = :patientId AND o.documentDate BETWEEN :startDate AND :endDate ORDER BY o.documentDate DESC")
    List<OtherDocument> findByPatientIdAndDateRange(@Param("patientId") Long patientId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);
}
