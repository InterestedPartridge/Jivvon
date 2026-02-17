package com.jivvon.jivvon.dto;

import com.jivvon.jivvon.entities.VitalSign;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VitalSignResponse {
    private Long id;
    private Long patientId;
    private VitalSign.VitalType vitalType;
    private String value;
    private String unit;
    private LocalDateTime recordedAt;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static VitalSignResponse fromEntity(VitalSign vitalSign) {
        return new VitalSignResponse(
                vitalSign.getId(),
                vitalSign.getPatientId(),
                vitalSign.getVitalType(),
                vitalSign.getValue(),
                vitalSign.getUnit(),
                vitalSign.getRecordedAt(),
                vitalSign.getNotes(),
                vitalSign.getCreatedAt(),
                vitalSign.getUpdatedAt()
        );
    }
}
