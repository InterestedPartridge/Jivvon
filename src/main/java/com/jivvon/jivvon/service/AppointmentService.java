package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.AppointmentRequest;
import com.jivvon.jivvon.dto.AppointmentResponse;
import com.jivvon.jivvon.entities.Appointment;
import com.jivvon.jivvon.repositories.AppointmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;

    @Transactional
    public AppointmentResponse createAppointment(Long patientId, AppointmentRequest request) {
        // Validate appointment date is not in the past
        if (request.getAppointmentDate() != null && request.getAppointmentDate().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Cannot schedule an appointment in the past");
        }
        // Validate duration is reasonable (1 minute to 8 hours)
        if (request.getDurationMinutes() != null && (request.getDurationMinutes() < 1 || request.getDurationMinutes() > 480)) {
            throw new IllegalArgumentException("Duration must be between 1 and 480 minutes");
        }
        
        Appointment appointment = new Appointment();
        appointment.setPatientId(patientId);
        appointment.setDoctorName(request.getDoctorName());
        appointment.setClinicName(request.getClinicName());
        appointment.setSpecialty(request.getSpecialty());
        appointment.setAppointmentDate(request.getAppointmentDate());
        appointment.setDurationMinutes(request.getDurationMinutes() != null ? request.getDurationMinutes() : 30);
        appointment.setStatus(Appointment.AppointmentStatus.SCHEDULED);
        appointment.setReason(request.getReason());
        appointment.setNotes(request.getNotes());
        appointment.setReminderEnabled(request.getReminderEnabled() != null ? request.getReminderEnabled() : true);

        Appointment saved = appointmentRepository.save(appointment);
        return AppointmentResponse.fromEntity(saved);
    }

    public List<AppointmentResponse> getAllAppointments(Long patientId) {
        return appointmentRepository.findByPatientIdOrderByAppointmentDateDesc(patientId)
                .stream()
                .map(AppointmentResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<AppointmentResponse> getUpcomingAppointments(Long patientId) {
        return appointmentRepository.findUpcomingAppointments(patientId, LocalDateTime.now())
                .stream()
                .map(AppointmentResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<AppointmentResponse> getPastAppointments(Long patientId) {
        return appointmentRepository.findPastAppointments(patientId, LocalDateTime.now())
                .stream()
                .map(AppointmentResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<AppointmentResponse> getAppointmentsByStatus(Long patientId, Appointment.AppointmentStatus status) {
        return appointmentRepository.findByPatientIdAndStatusOrderByAppointmentDateAsc(patientId, status)
                .stream()
                .map(AppointmentResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public AppointmentResponse updateAppointment(Long id, Long patientId, AppointmentRequest request) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));

        if (!appointment.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to appointment");
        }
        
        // Validate appointment date is not in the past (for rescheduling)
        if (request.getAppointmentDate() != null && request.getAppointmentDate().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Cannot reschedule an appointment to a past date");
        }

        appointment.setDoctorName(request.getDoctorName());
        appointment.setClinicName(request.getClinicName());
        appointment.setSpecialty(request.getSpecialty());
        appointment.setAppointmentDate(request.getAppointmentDate());
        appointment.setDurationMinutes(request.getDurationMinutes());
        appointment.setReason(request.getReason());
        appointment.setNotes(request.getNotes());
        appointment.setReminderEnabled(request.getReminderEnabled());

        Appointment updated = appointmentRepository.save(appointment);
        return AppointmentResponse.fromEntity(updated);
    }

    @Transactional
    public AppointmentResponse cancelAppointment(Long id, Long patientId) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));

        if (!appointment.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to appointment");
        }

        appointment.setStatus(Appointment.AppointmentStatus.CANCELLED);
        Appointment updated = appointmentRepository.save(appointment);
        return AppointmentResponse.fromEntity(updated);
    }

    @Transactional
    public void deleteAppointment(Long id, Long patientId) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found"));

        if (!appointment.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to appointment");
        }

        appointmentRepository.delete(appointment);
    }
}
