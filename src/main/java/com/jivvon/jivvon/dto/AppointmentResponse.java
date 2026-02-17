package com.jivvon.jivvon.dto;

import com.jivvon.jivvon.entities.Appointment;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AppointmentResponse {
    private Long id;
    private Long patientId;
    private String doctorName;
    private String clinicName;
    private String specialty;
    private LocalDateTime appointmentDate;
    private Integer durationMinutes;
    private Appointment.AppointmentStatus status;
    private String reason;
    private String notes;
    private Boolean reminderEnabled;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static AppointmentResponse fromEntity(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(),
                appointment.getPatientId(),
                appointment.getDoctorName(),
                appointment.getClinicName(),
                appointment.getSpecialty(),
                appointment.getAppointmentDate(),
                appointment.getDurationMinutes(),
                appointment.getStatus(),
                appointment.getReason(),
                appointment.getNotes(),
                appointment.getReminderEnabled(),
                appointment.getCreatedAt(),
                appointment.getUpdatedAt()
        );
    }
}
