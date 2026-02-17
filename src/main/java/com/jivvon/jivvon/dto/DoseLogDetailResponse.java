package com.jivvon.jivvon.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DoseLogDetailResponse {
    private Long id;
    private Long medicationId;
    private String medicineName;
    private String dosage;
    private LocalDateTime takenAt;
    private String timing;
    private String notes;
}
