package com.jivvon.jivvon.dto;

import com.jivvon.jivvon.entities.VitalSign;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VitalSignRequest {
    private VitalSign.VitalType vitalType;
    private String value;
    private String unit;
    private LocalDateTime recordedAt;
    private String notes;
}
