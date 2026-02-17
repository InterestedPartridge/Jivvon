package com.jivvon.jivvon.dto;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class PrescriptionResponse {
    private Long id;
    private String fileName;
    private String prescriptionName;
    private String fileUrl;
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime visitDate;
    private String doctorName;
    private String clinicName;
    private Long fileSize;
    private String mimeType;
}