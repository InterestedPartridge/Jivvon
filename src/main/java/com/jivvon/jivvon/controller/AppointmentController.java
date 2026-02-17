package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.AppointmentRequest;
import com.jivvon.jivvon.dto.AppointmentResponse;
import com.jivvon.jivvon.entities.Appointment;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import com.jivvon.jivvon.service.AppointmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/appointments")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AppointmentController {

    private final AppointmentService appointmentService;
    private final UserRepository userRepository;
    private final PatientRepository patientRepository;

    @PostMapping
    public ResponseEntity<AppointmentResponse> createAppointment(
            @RequestBody AppointmentRequest request,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        AppointmentResponse response = appointmentService.createAppointment(patientId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<AppointmentResponse>> getAllAppointments(Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<AppointmentResponse> appointments = appointmentService.getAllAppointments(patientId);
        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/upcoming")
    public ResponseEntity<List<AppointmentResponse>> getUpcomingAppointments(Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<AppointmentResponse> appointments = appointmentService.getUpcomingAppointments(patientId);
        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/past")
    public ResponseEntity<List<AppointmentResponse>> getPastAppointments(Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<AppointmentResponse> appointments = appointmentService.getPastAppointments(patientId);
        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<AppointmentResponse>> getAppointmentsByStatus(
            @PathVariable(name = "status") Appointment.AppointmentStatus status,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<AppointmentResponse> appointments = appointmentService.getAppointmentsByStatus(patientId, status);
        return ResponseEntity.ok(appointments);
    }

    @PutMapping("/{id}")
    public ResponseEntity<AppointmentResponse> updateAppointment(
            @PathVariable(name = "id") Long id,
            @RequestBody AppointmentRequest request,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        AppointmentResponse response = appointmentService.updateAppointment(id, patientId, request);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<AppointmentResponse> cancelAppointment(
            @PathVariable(name = "id") Long id,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        AppointmentResponse response = appointmentService.cancelAppointment(id, patientId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAppointment(
            @PathVariable(name = "id") Long id,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        appointmentService.deleteAppointment(id, patientId);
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
