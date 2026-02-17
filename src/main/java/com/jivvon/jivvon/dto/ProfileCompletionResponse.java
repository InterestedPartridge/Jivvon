package com.jivvon.jivvon.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileCompletionResponse {
    private Long patientId;
    private String fullName;
    private LocalDate dateOfBirth;
    private String gender;
    private String bloodGroup;
    private String phone;
    private Double heightCm;
    private Double weightKg;
    private String emergencyContactName;
    private String emergencyContactPhone;
    private String knownAllergies;
    private String chronicConditions;
    private String address;
    private Boolean profileCompleted;
}
