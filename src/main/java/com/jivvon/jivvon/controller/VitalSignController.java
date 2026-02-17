package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.VitalSignRequest;
import com.jivvon.jivvon.dto.VitalSignResponse;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.entities.VitalSign;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import com.jivvon.jivvon.service.VitalSignService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/vitals")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class VitalSignController {

    private final VitalSignService vitalSignService;
    private final UserRepository userRepository;
    private final PatientRepository patientRepository;

    @PostMapping
    public ResponseEntity<VitalSignResponse> addVitalSign(
            @RequestBody VitalSignRequest request,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        VitalSignResponse response = vitalSignService.addVitalSign(patientId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<VitalSignResponse>> getAllVitals(Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<VitalSignResponse> vitals = vitalSignService.getAllVitalsByPatient(patientId);
        return ResponseEntity.ok(vitals);
    }

    @GetMapping("/type/{vitalType}")
    public ResponseEntity<List<VitalSignResponse>> getVitalsByType(
            @PathVariable(name = "vitalType") VitalSign.VitalType vitalType,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<VitalSignResponse> vitals = vitalSignService.getVitalsByType(patientId, vitalType);
        return ResponseEntity.ok(vitals);
    }

    @GetMapping("/latest")
    public ResponseEntity<List<VitalSignResponse>> getLatestVitals(Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<VitalSignResponse> vitals = vitalSignService.getLatestVitals(patientId);
        return ResponseEntity.ok(vitals);
    }

    @GetMapping("/range")
    public ResponseEntity<List<VitalSignResponse>> getVitalsByDateRange(
            @RequestParam(name = "startDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(name = "endDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<VitalSignResponse> vitals = vitalSignService.getVitalsByDateRange(patientId, startDate, endDate);
        return ResponseEntity.ok(vitals);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVitalSign(
            @PathVariable(name = "id") Long id,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        vitalSignService.deleteVitalSign(id, patientId);
        return ResponseEntity.noContent().build();
    }

    private Long getPatientIdFromAuth(Authentication authentication) {
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Patient patient = patientRepository.findByAccountHolderId(user.getId())
                .orElseThrow(() -> new RuntimeException("Patient profile not found"));
        return patient.getId();
    }
}
