package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByPatientIdOrderByAppointmentDateDesc(Long patientId);

    List<Appointment> findByPatientIdAndStatusOrderByAppointmentDateAsc(Long patientId, Appointment.AppointmentStatus status);

    @Query("SELECT a FROM Appointment a WHERE a.patientId = :patientId AND a.appointmentDate >= :now ORDER BY a.appointmentDate ASC")
    List<Appointment> findUpcomingAppointments(@Param("patientId") Long patientId, @Param("now") LocalDateTime now);

    @Query("SELECT a FROM Appointment a WHERE a.patientId = :patientId AND a.appointmentDate < :now ORDER BY a.appointmentDate DESC")
    List<Appointment> findPastAppointments(@Param("patientId") Long patientId, @Param("now") LocalDateTime now);

    @Query("SELECT a FROM Appointment a WHERE a.patientId = :patientId AND a.appointmentDate BETWEEN :startDate AND :endDate ORDER BY a.appointmentDate ASC")
    List<Appointment> findByPatientIdAndDateRange(
            @Param("patientId") Long patientId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    /* ----- global search ----- */
    @Query("""
        SELECT a FROM Appointment a
        WHERE a.patientId = :patientId
          AND (LOWER(a.doctorName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(a.clinicName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(a.specialty) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(a.reason) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY a.appointmentDate DESC
    """)
    List<Appointment> searchByPatientId(@Param("patientId") Long patientId,
                                        @Param("q") String query);

    List<Appointment> findByPatientIdAndAppointmentDateBetweenOrderByAppointmentDateAsc(
            Long patientId,
            LocalDateTime startDate,
            LocalDateTime endDate
    );
}
