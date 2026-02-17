package com.jivvon.jivvon.dto;

import com.jivvon.jivvon.entities.Appointment;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AppointmentRequest {
    private String doctorName;
    private String clinicName;
    private String specialty;
    private LocalDateTime appointmentDate;
    private Integer durationMinutes;
    private String reason;
    private String notes;
    private Boolean reminderEnabled;
}
