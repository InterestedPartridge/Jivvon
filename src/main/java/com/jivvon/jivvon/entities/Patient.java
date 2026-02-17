package com.jivvon.jivvon.entities;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Patient {
    @Id @GeneratedValue
    private Long id;

    // Basic Information
    @Column(nullable = false)
    private String fullName;
    private LocalDate dateOfBirth;
    private String gender; // MALE, FEMALE, OTHER
    private String phone;
    private String bloodGroup; // A+, A-, B+, B-, AB+, AB-, O+, O-

    // Physical Attributes
    private Double heightCm; // Height in centimeters
    private Double weightKg; // Weight in kilograms

    // Emergency Contact
    private String emergencyContactName;
    private String emergencyContactPhone;

    // Medical Information
    @Column(length = 1000)
    private String knownAllergies; // Comma-separated or JSON
    
    @Column(length = 1000)
    private String chronicConditions; // Comma-separated or JSON

    // Address (optional)
    private String address;
    
    // Profile Completion Status
    @Column(nullable = false)
    @Builder.Default
    private Boolean profileCompleted = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id")
    private Family family;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_holder_id", unique = true, nullable = false)
    private User accountHolder;   // login that owns this profile
}