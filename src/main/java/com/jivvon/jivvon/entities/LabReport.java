package com.jivvon.jivvon.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_reports")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Column(name = "report_name", nullable = false)
    private String reportName;

    @Column(name = "test_date", nullable = false)
    private LocalDateTime testDate;

    @Column(name = "lab_name")
    private String labName;

    @Column(name = "doctor_name")
    private String doctorName;

    @Column(nullable = false, length = 50)
    @Enumerated(EnumType.STRING)
    private ReportCategory category;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "mime_type", length = 100)
    private String mimeType;

    @Column(nullable = false, length = 50)
    @Enumerated(EnumType.STRING)
    private ReportStatus status = ReportStatus.READY;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum ReportCategory {
        // Lab test types only
        BLOOD_TEST,
        URINE_TEST,
        IMAGING,
        BIOPSY,
        OTHER
    }

    public enum ReportStatus {
        PENDING,
        READY,
        REVIEWED
    }
}
