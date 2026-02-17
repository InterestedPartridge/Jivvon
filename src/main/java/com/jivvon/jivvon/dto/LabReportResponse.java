package com.jivvon.jivvon.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.jivvon.jivvon.entities.LabReport;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabReportResponse {
    private Long id;
    private Long patientId;
    private String reportName;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime testDate;
    private String labName;
    private String doctorName;
    private LabReport.ReportCategory category;
    private String filePath;
    private Long fileSize;
    private String mimeType;
    private LabReport.ReportStatus status;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static LabReportResponse fromEntity(LabReport labReport) {
        return new LabReportResponse(
                labReport.getId(),
                labReport.getPatientId(),
                labReport.getReportName(),
                labReport.getTestDate(),
                labReport.getLabName(),
                labReport.getDoctorName(),
                labReport.getCategory(),
                labReport.getFilePath(),
                labReport.getFileSize(),
                labReport.getMimeType(),
                labReport.getStatus(),
                labReport.getNotes(),
                labReport.getCreatedAt(),
                labReport.getUpdatedAt()
        );
    }
}
