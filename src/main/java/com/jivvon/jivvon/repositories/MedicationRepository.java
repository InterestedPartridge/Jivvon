package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.Medication;
import com.jivvon.jivvon.entities.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface MedicationRepository extends JpaRepository<Medication, Long> {

    /* ----- patient-centric lists ----- */
    List<Medication> findByPatientOrderByStartDateDesc(Patient patient);

    /* ----- active on a given date ----- */
    @Query("""
        select m from Medication m
        where m.patient = :patient
          and m.startDate <= :date
          and (m.endDate is null or m.endDate >= :date)
        order by m.startDate desc
    """)
    List<Medication> findActiveOnDate(@Param("patient") Patient patient,
                                      @Param("date") LocalDate date);

    /* ----- past medications (endDate < referenceDate) ----- */
    @Query("""
        select m from Medication m
        where m.patient = :patient
          and m.endDate is not null
          and m.endDate < :date
        order by m.endDate desc
    """)
    List<Medication> findPastMedications(@Param("patient") Patient patient,
                                         @Param("date") LocalDate date);

    /* ----- upcoming medications (startDate > referenceDate) ----- */
    @Query("""
        select m from Medication m
        where m.patient = :patient
          and m.startDate > :date
        order by m.startDate asc
    """)
    List<Medication> findUpcomingMedications(@Param("patient") Patient patient,
                                             @Param("date") LocalDate date);

    /* ----- bulk reminder query (cron job) ----- */
    @Query("""
        select m from Medication m
        where m.reminderEnabled = true
          and :today between m.startDate and coalesce(m.endDate, :today)
    """)
    List<Medication> findRemindersForToday(LocalDate today);

    /* ----- due reminders by patient and timing ----- */
    @Query("""
        SELECT DISTINCT m FROM Medication m
        JOIN m.timings t
        WHERE m.patient = :patient
          AND m.reminderEnabled = true
          AND :today BETWEEN m.startDate AND COALESCE(m.endDate, :today)
          AND t = :timing
    """)
    List<Medication> findDueRemindersByPatientAndTiming(
            @Param("patient") Patient patient,
            @Param("today") LocalDate today,
            @Param("timing") Medication.Timing timing);

    /* ----- global search ----- */
    @Query("""
        SELECT m FROM Medication m
        WHERE m.patient = :patient
          AND (LOWER(m.medicineName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(m.dosage) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(m.notes) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY m.startDate DESC
    """)
    List<Medication> searchByPatient(@Param("patient") Patient patient,
                                     @Param("q") String query);

}