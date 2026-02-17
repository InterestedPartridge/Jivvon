package com.jivvon.jivvon.dto;

import lombok.Data;
import java.time.LocalDate;

@Data
public class ProfileCompletionRequest {
    // Required fields
    private String fullName;
    private LocalDate dateOfBirth;
    private String gender; // MALE, FEMALE, OTHER
    private String bloodGroup; // A+, A-, B+, B-, AB+, AB-, O+, O-
    private String phone;

    // Optional but recommended
    private Double heightCm;
    private Double weightKg;
    private String emergencyContactName;
    private String emergencyContactPhone;
    private String knownAllergies;
    private String chronicConditions;
    private String address;
}
