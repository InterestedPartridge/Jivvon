package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.PatientResponse;
import com.jivvon.jivvon.service.PatientService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/patients")
@RequiredArgsConstructor
public class PatientController {

    private final PatientService patientService;

    /**
     * Get the current logged-in user's patient profile.
     * GET /api/v1/patients/me
     */
    @GetMapping("/me")
    public PatientResponse getMyProfile(@AuthenticationPrincipal UserDetails userDetails) {
        return patientService.getMyProfile(userDetails.getUsername());
    }

    /**
     * Get patient details by ID.
     * Only accessible by the patient themselves or family members.
     * GET /api/v1/patients/{patientId}
     */
    @GetMapping("/{patientId}")
    public PatientResponse getPatientById(
            @PathVariable(name = "patientId") Long patientId,
            @AuthenticationPrincipal UserDetails userDetails) {
        return patientService.getPatientById(patientId, userDetails.getUsername());
    }
}
