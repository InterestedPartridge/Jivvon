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
public class LabReportRequest {
    private String reportName;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime testDate;
    private String labName;
    private String doctorName;
    private LabReport.ReportCategory category;
    private String notes;
}
