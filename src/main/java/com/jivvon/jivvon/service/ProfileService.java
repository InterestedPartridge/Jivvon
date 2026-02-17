package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.ProfileCompletionRequest;
import com.jivvon.jivvon.dto.ProfileCompletionResponse;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProfileService {
    
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    @Transactional
    public ProfileCompletionResponse completeProfile(String email, String phoneNumber, ProfileCompletionRequest request) {
        // Validate required fields
        if (request.getFullName() == null || request.getFullName().trim().isEmpty()) {
            throw new IllegalArgumentException("Full name is required");
        }
        if (request.getDateOfBirth() == null) {
            throw new IllegalArgumentException("Date of birth is required");
        }
        if (request.getGender() == null || request.getGender().trim().isEmpty()) {
            throw new IllegalArgumentException("Gender is required");
        }
        if (request.getBloodGroup() == null || request.getBloodGroup().trim().isEmpty()) {
            throw new IllegalArgumentException("Blood group is required");
        }
        if (request.getPhone() == null || request.getPhone().trim().isEmpty()) {
            throw new IllegalArgumentException("Phone number is required");
        }
        
        // Validate numeric fields if provided
        if (request.getHeightCm() != null && (request.getHeightCm() < 50 || request.getHeightCm() > 300)) {
            throw new IllegalArgumentException("Height must be between 50 and 300 cm");
        }
        if (request.getWeightKg() != null && (request.getWeightKg() < 1 || request.getWeightKg() > 500)) {
            throw new IllegalArgumentException("Weight must be between 1 and 500 kg");
        }
        
        // Find user by email or phone
        final User user;
        if (email != null) {
            user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found with email: " + email));
        } else if (phoneNumber != null) {
            user = userRepository.findByPhoneNumber(phoneNumber)
                .orElseThrow(() -> new RuntimeException("User not found with phone: " + phoneNumber));
        } else {
            throw new RuntimeException("Email or phone number is required");
        }

        // Get or create patient profile
        Patient patient = patientRepository.findByAccountHolderId(user.getId())
            .orElseGet(() -> {
                Patient newPatient = new Patient();
                newPatient.setAccountHolder(user);
                return newPatient;
            });

        // Update patient fields
        patient.setFullName(request.getFullName());
        patient.setDateOfBirth(request.getDateOfBirth());
        patient.setGender(request.getGender());
        patient.setBloodGroup(request.getBloodGroup());
        patient.setPhone(request.getPhone());
        
        // Optional fields
        if (request.getHeightCm() != null) patient.setHeightCm(request.getHeightCm());
        if (request.getWeightKg() != null) patient.setWeightKg(request.getWeightKg());
        if (request.getEmergencyContactName() != null) patient.setEmergencyContactName(request.getEmergencyContactName());
        if (request.getEmergencyContactPhone() != null) patient.setEmergencyContactPhone(request.getEmergencyContactPhone());
        if (request.getKnownAllergies() != null) patient.setKnownAllergies(request.getKnownAllergies());
        if (request.getChronicConditions() != null) patient.setChronicConditions(request.getChronicConditions());
        if (request.getAddress() != null) patient.setAddress(request.getAddress());
        
        // Mark profile as completed
        patient.setProfileCompleted(true);
        
        // Save patient
        Patient savedPatient = patientRepository.save(patient);

        // Update user's full name if provided
        if (request.getFullName() != null && !request.getFullName().isEmpty()) {
            user.setFullName(request.getFullName());
            userRepository.save(user);
        }

        // Return response
        return mapToResponse(savedPatient);
    }

    @Transactional(readOnly = true)
    public ProfileCompletionResponse getProfile(String email, String phoneNumber) {
        User user = null;
        if (email != null) {
            user = userRepository.findByEmail(email).orElse(null);
        } else if (phoneNumber != null) {
            user = userRepository.findByPhoneNumber(phoneNumber).orElse(null);
        }

        if (user == null) {
            return null;
        }

        Patient patient = patientRepository.findByAccountHolderId(user.getId()).orElse(null);
        if (patient == null) {
            return null;
        }

        return mapToResponse(patient);
    }

    @Transactional(readOnly = true)
    public boolean isProfileComplete(String email, String phoneNumber) {
        User user = null;
        if (email != null) {
            user = userRepository.findByEmail(email).orElse(null);
        } else if (phoneNumber != null) {
            user = userRepository.findByPhoneNumber(phoneNumber).orElse(null);
        }

        if (user == null) {
            return false;
        }

        Patient patient = patientRepository.findByAccountHolderId(user.getId()).orElse(null);
        return patient != null && Boolean.TRUE.equals(patient.getProfileCompleted());
    }

    private ProfileCompletionResponse mapToResponse(Patient patient) {
        return ProfileCompletionResponse.builder()
            .patientId(patient.getId())
            .fullName(patient.getFullName())
            .dateOfBirth(patient.getDateOfBirth())
            .gender(patient.getGender())
            .bloodGroup(patient.getBloodGroup())
            .phone(patient.getPhone())
            .heightCm(patient.getHeightCm())
            .weightKg(patient.getWeightKg())
            .emergencyContactName(patient.getEmergencyContactName())
            .emergencyContactPhone(patient.getEmergencyContactPhone())
            .knownAllergies(patient.getKnownAllergies())
            .chronicConditions(patient.getChronicConditions())
            .address(patient.getAddress())
            .profileCompleted(patient.getProfileCompleted())
            .build();
    }
}
