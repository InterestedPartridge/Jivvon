package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.PatientResponse;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PatientService {

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    /**
     * Get patient details for the currently logged-in user.
     */
    public PatientResponse getMyProfile(String callerEmail) {
        Patient patient = getPatientByEmail(callerEmail);
        return toResponse(patient);
    }

    /**
     * Get patient details by ID.
     * Only the patient themselves or family members can view.
     */
    public PatientResponse getPatientById(Long patientId, String callerEmail) {
        Patient callerPatient = getPatientByEmail(callerEmail);
        Patient targetPatient = patientRepository.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

        // Check access: either same patient or same family
        boolean isSamePatient = callerPatient.getId().equals(targetPatient.getId());
        boolean isSameFamily = callerPatient.getFamily() != null 
                && targetPatient.getFamily() != null
                && callerPatient.getFamily().getId().equals(targetPatient.getFamily().getId());

        if (!isSamePatient && !isSameFamily) {
            throw new AccessDeniedException("You can only view your own profile or family members");
        }

        return toResponse(targetPatient);
    }

    /* ---------- helpers ---------- */
    private Patient getPatientByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return patientRepository.findByAccountHolder(user)
                .orElseThrow(() -> new IllegalArgumentException("Patient profile not found"));
    }

    private PatientResponse toResponse(Patient patient) {
        PatientResponse response = new PatientResponse();
        response.setId(patient.getId());
        response.setFullName(patient.getFullName());
        response.setDateOfBirth(patient.getDateOfBirth());
        response.setGender(patient.getGender());
        response.setPhone(patient.getPhone());
        
        // Include family invite code if patient belongs to a family
        if (patient.getFamily() != null) {
            response.setFamilyInviteCode(patient.getFamily().getInviteCode());
        }
        
        return response;
    }
}
