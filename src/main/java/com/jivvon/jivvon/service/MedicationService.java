package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.*;
import com.jivvon.jivvon.entities.*;
import com.jivvon.jivvon.repositories.MedicationDoseLogRepository;
import com.jivvon.jivvon.repositories.MedicationRepository;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MedicationService {

    private final MedicationRepository medicationRepository;
    private final MedicationDoseLogRepository doseLogRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    /* ---------- create ---------- */
    @Transactional
    public MedicationResponse create(MedicationRequest dto, String callerEmail) {
        Patient patient = getPatientByEmail(callerEmail);
        // If patientId is provided, validate it matches. Otherwise, use caller's patient.
        if (dto.getPatientId() != null && !patient.getId().equals(dto.getPatientId())) {
            throw new AccessDeniedException("You can only add medications for yourself");
        }

        // Validate start date is not in the past
        if (dto.getStartDate() != null && dto.getStartDate().isBefore(java.time.LocalDate.now())) {
            throw new IllegalArgumentException("Start date cannot be in the past");
        }
        
        // Validate end date is after start date
        if (dto.getEndDate() != null && dto.getStartDate() != null 
                && dto.getEndDate().isBefore(dto.getStartDate())) {
            throw new IllegalArgumentException("End date cannot be before start date");
        }

        List<Medication.Timing> timings = dto.getTimings().stream()
                .map(Medication.Timing::valueOf)
                .collect(java.util.stream.Collectors.toList());

        Medication med = Medication.builder()
                .patient(patient)
                .medicineName(dto.getMedicineName())
                .dosage(dto.getDosage())
                .timings(timings)
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .frequency(Medication.Frequency.valueOf(dto.getFrequency()))
                .customDays(joinInts(dto.getCustomDays()))
                .reminderEnabled(dto.getReminder() == null ? Boolean.TRUE : dto.getReminder())
                .notes(dto.getNotes())
                .doctorName(dto.getDoctorName())
                .clinicName(dto.getClinicName())
                .build();

        medicationRepository.save(med);
        return toResponse(med);
    }

    /* ---------- update ---------- */
    @Transactional
    public MedicationResponse update(Long medId, MedicationRequest dto, String callerEmail) {
        Medication med = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
        validateOwnership(med, callerEmail);
        
        // Validate end date is after start date
        if (dto.getEndDate() != null && dto.getStartDate() != null 
                && dto.getEndDate().isBefore(dto.getStartDate())) {
            throw new IllegalArgumentException("End date cannot be before start date");
        }
        
        List<Medication.Timing> timings = dto.getTimings().stream()
                .map(Medication.Timing::valueOf)
                .collect(java.util.stream.Collectors.toList());
        med.setMedicineName(dto.getMedicineName());
        med.setDosage(dto.getDosage());
        med.setTimings(timings);
        med.setStartDate(dto.getStartDate());
        med.setEndDate(dto.getEndDate());
        med.setFrequency(Medication.Frequency.valueOf(dto.getFrequency()));
        med.setCustomDays(joinInts(dto.getCustomDays()));
        med.setReminderEnabled(dto.getReminder() == null ? Boolean.TRUE : dto.getReminder());
        med.setNotes(dto.getNotes());
        med.setDoctorName(dto.getDoctorName());
        med.setClinicName(dto.getClinicName());

        return toResponse(med);
    }

    /* ---------- soft stop ---------- */
    @Transactional
    public void stop(Long medId, String callerEmail) {
        Medication med = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
        validateOwnership(med, callerEmail);
        med.setEndDate(LocalDate.now());
    }

    /* ---------- delete ---------- */
    @Transactional
    public void delete(Long medId, String callerEmail) {
        Medication med = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
        validateOwnership(med, callerEmail);
        medicationRepository.delete(med);
    }

    /* ---------- single ---------- */
    public MedicationResponse getSingle(Long medId, String callerEmail) {
        Medication med = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
        validateOwnership(med, callerEmail);
        return toResponse(med);
    }

    /* ---------- list my medications ---------- */
    public List<MedicationResponse> listMyMedications(String callerEmail,
                                                       MedicationStatus status,
                                                       LocalDate date) {
        Patient patient = getPatientByEmail(callerEmail);
        LocalDate refDate = (date != null) ? date : LocalDate.now();

        List<Medication> meds = switch (status) {
            case ACTIVE   -> medicationRepository.findActiveOnDate(patient, refDate);
            case PAST     -> medicationRepository.findPastMedications(patient, refDate);
            case UPCOMING -> medicationRepository.findUpcomingMedications(patient, refDate);
            case ALL      -> medicationRepository.findByPatientOrderByStartDateDesc(patient);
        };

        return meds.stream().map(this::toResponse).toList();
    }

    /* ---------- list ---------- */
    public List<MedicationResponse> listForPatient(Long patientId, String callerEmail,
                                                   MedicationStatus status, LocalDate date) {
        Patient patient = getPatientByEmail(callerEmail);
        if (!patient.getId().equals(patientId))
            throw new AccessDeniedException("You can only list your own medications");

        LocalDate refDate = (date != null) ? date : LocalDate.now();

        List<Medication> meds = switch (status) {
            case ACTIVE   -> medicationRepository.findActiveOnDate(patient, refDate);
            case PAST     -> medicationRepository.findPastMedications(patient, refDate);
            case UPCOMING -> medicationRepository.findUpcomingMedications(patient, refDate);
            case ALL      -> medicationRepository.findByPatientOrderByStartDateDesc(patient);
        };

        return meds.stream().map(this::toResponse).toList();
    }

    /* ---------- mark dose ---------- */
    @Transactional
    public DoseLogResponse markDose(Long medId, DoseLogRequest dto, String callerEmail) {
        Medication med = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
        validateOwnership(med, callerEmail);

        MedicationDoseLog log = MedicationDoseLog.builder()
                .medication(med)
                .takenAt(dto.getTakenAt() == null ? LocalDateTime.now() : dto.getTakenAt())
                .timing(dto.getTiming())
                .notes(dto.getNotes())
                .build();
        doseLogRepository.save(log);
        return toResponse(log);
    }

    /* ---------- dose history ---------- */
    public List<DoseLogResponse> doseHistory(Long medId, String callerEmail,
                                             LocalDate from, LocalDate to) {
        Medication med = medicationRepository.findById(medId)
                .orElseThrow(() -> new IllegalArgumentException("Medication not found"));
        validateOwnership(med, callerEmail);

        /* ---------- business defaults ---------- */
        if (from == null) from = LocalDate.now().minusMonths(3);
        if (to == null)   to = LocalDate.now();

        /* ---------- inclusive whole-day range ---------- */
        LocalDateTime fromTime = from.atStartOfDay();
        LocalDateTime toTime   = to.plusDays(1).atStartOfDay(); // exclusive upper bound

        return doseLogRepository.findByMedicationAndTakenAtBetweenOrderByTakenAtDesc(
                        med, fromTime, toTime)
                .stream().map(this::toResponse).toList();
    }

    /* ---------- delete dose log ---------- */
    @Transactional
    public void deleteDose(Long doseId, String callerEmail) {
        MedicationDoseLog log = doseLogRepository.findById(doseId)
                .orElseThrow(() -> new IllegalArgumentException("Dose log not found"));
        validateOwnership(log.getMedication(), callerEmail);
        doseLogRepository.delete(log);
    }

    /* ---------- all dose history (cross-medication) ---------- */
    public List<DoseLogDetailResponse> allDoseHistory(String callerEmail,
                                                       LocalDate from, LocalDate to) {
        Patient patient = getPatientByEmail(callerEmail);
        if (from == null) from = LocalDate.now().minusMonths(1);
        if (to == null)   to = LocalDate.now();
        LocalDateTime fromTime = from.atStartOfDay();
        LocalDateTime toTime   = to.plusDays(1).atStartOfDay();
        return doseLogRepository.findByPatientAndDateRange(patient, fromTime, toTime)
                .stream().map(this::toDetailResponse).toList();
    }

    private DoseLogDetailResponse toDetailResponse(MedicationDoseLog log) {
        return DoseLogDetailResponse.builder()
                .id(log.getId())
                .medicationId(log.getMedication().getId())
                .medicineName(log.getMedication().getMedicineName())
                .dosage(log.getMedication().getDosage())
                .takenAt(log.getTakenAt())
                .timing(log.getTiming())
                .notes(log.getNotes())
                .build();
    }

    /* ---------- Due Reminders for Polling (Individual Patient) ---------- */
    public List<MedicationResponse> getDueReminders(Long patientId, String callerEmail) {
        Patient callerPatient = getPatientByEmail(callerEmail);
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();

        // Map current time to appropriate timing
        Medication.Timing currentTiming = mapTimeToTiming(now);
        if (currentTiming == null) {
            return Collections.emptyList();
        }

        // Fetch medications due at this timing
        List<Medication> medications = medicationRepository.findDueRemindersByPatientAndTiming(
                callerPatient,
                today,
                currentTiming
        );

        // Filter by frequency schedule and already taken today
        return medications.stream()
                .filter(med -> isDueOnDate(med, today))
                .filter(med -> !hasTakenTodayForTiming(med, currentTiming))
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    /**
     * Checks if medication is due on the given date based on frequency.
     * Handles edge cases like:
     * - WEEKLY: matches same day of week as startDate
     * - BI_WEEKLY: every 14 days from startDate
     * - MONTHLY: same day of month, or last day if month is shorter
     * - CUSTOM: specific days of week (0=Sunday, 6=Saturday)
     */
    private boolean isDueOnDate(Medication med, LocalDate date) {
        LocalDate startDate = med.getStartDate();
        
        switch (med.getFrequency()) {
            case DAILY:
                return true;
                
            case WEEKLY:
                // Same day of week as start date
                return date.getDayOfWeek() == startDate.getDayOfWeek();
                
            case BI_WEEKLY:
                // Every 14 days from start date
                long daysBetween = java.time.temporal.ChronoUnit.DAYS.between(startDate, date);
                return daysBetween >= 0 && daysBetween % 14 == 0;
                
            case MONTHLY:
                // Same day of month, handling months with fewer days
                int targetDay = startDate.getDayOfMonth();
                int lastDayOfMonth = date.lengthOfMonth();
                
                if (targetDay > lastDayOfMonth) {
                    // If start was on 31st but this month only has 28/29/30 days,
                    // medication is due on last day of month
                    return date.getDayOfMonth() == lastDayOfMonth;
                }
                return date.getDayOfMonth() == targetDay;
                
            case CUSTOM:
                // Custom days stored as comma-separated: 0=Sunday, 1=Monday, ..., 6=Saturday
                String customDays = med.getCustomDays();
                if (customDays == null || customDays.isBlank()) {
                    return false;
                }
                // Java DayOfWeek: MONDAY=1, SUNDAY=7
                // Our format: SUNDAY=0, MONDAY=1, ..., SATURDAY=6
                int todayDayOfWeek = date.getDayOfWeek().getValue() % 7; // Convert: SUNDAY(7) -> 0
                return Arrays.stream(customDays.split(","))
                        .map(String::trim)
                        .map(Integer::parseInt)
                        .anyMatch(day -> day == todayDayOfWeek);
                        
            default:
                return false;
        }
    }

    /**
     * Maps the current time to the appropriate medication timing.
     * Gap-free coverage: every hour of the day maps to a timing.
     *
     * Timing Windows (no gaps):
     *   PRE_BREAKFAST   → 05:00 – 07:59
     *   POST_BREAKFAST  → 08:00 – 10:59
     *   PRE_LUNCH       → 11:00 – 12:59
     *   POST_LUNCH      → 13:00 – 15:59
     *   PRE_DINNER      → 16:00 – 18:59
     *   POST_DINNER     → 19:00 – 21:29
     *   BEDTIME         → 21:30 – 04:59 (next day, wraps around midnight)
     *
     * Returns null only if timing is not relevant (currently never null — full coverage).
     */
    private Medication.Timing mapTimeToTiming(LocalTime now) {
        if (!now.isBefore(LocalTime.of(5, 0)) && now.isBefore(LocalTime.of(8, 0))) {
            return Medication.Timing.PRE_BREAKFAST;
        }
        if (!now.isBefore(LocalTime.of(8, 0)) && now.isBefore(LocalTime.of(11, 0))) {
            return Medication.Timing.POST_BREAKFAST;
        }
        if (!now.isBefore(LocalTime.of(11, 0)) && now.isBefore(LocalTime.of(13, 0))) {
            return Medication.Timing.PRE_LUNCH;
        }
        if (!now.isBefore(LocalTime.of(13, 0)) && now.isBefore(LocalTime.of(16, 0))) {
            return Medication.Timing.POST_LUNCH;
        }
        if (!now.isBefore(LocalTime.of(16, 0)) && now.isBefore(LocalTime.of(19, 0))) {
            return Medication.Timing.PRE_DINNER;
        }
        if (!now.isBefore(LocalTime.of(19, 0)) && now.isBefore(LocalTime.of(21, 30))) {
            return Medication.Timing.POST_DINNER;
        }
        // BEDTIME: 21:30 – 04:59 (wraps midnight)
        return Medication.Timing.BEDTIME;
    }

    /**
     * Checks if the medication has been taken today for the given timing.
     */
    private boolean hasTakenTodayForTiming(Medication med, Medication.Timing timing) {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = LocalDate.now().plusDays(1).atStartOfDay();

        List<MedicationDoseLog> logs = doseLogRepository.findByMedicationAndTakenAtBetweenOrderByTakenAtDesc(
                med, startOfDay, endOfDay
        );

        // Check if any dose was logged within this timing window today
        return logs.stream().anyMatch(log -> {
            LocalTime takenTime = log.getTakenAt().toLocalTime();
            Medication.Timing logTiming = mapTimeToTiming(takenTime);
            return timing.equals(logTiming);
        });
    }

    /* ---------- reminder feed ---------- */
    public List<MedicationResponse> remindersFor(LocalDate date) {
        return medicationRepository.findRemindersForToday(date)
                .stream()
                .filter(med -> isDueOnDate(med, date))
                .map(this::toResponse)
                .toList();
    }

    /* ---------- helpers ---------- */
    private Patient getPatientByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return patientRepository.findByAccountHolder(user)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));
    }

    private void validateOwnership(Medication med, String email) {
        if (!med.getPatient().getAccountHolder().getEmail().equals(email))
            throw new AccessDeniedException("Not your medication");
    }

    /* ---------- tiny helpers ---------- */
    private static String joinInts(List<Integer> list) {
        if (list == null || list.isEmpty()) return null;
        return list.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    private static List<Integer> splitInts(String csv) {
        if (csv == null || csv.isBlank()) return null;
        return Arrays.stream(csv.split(",")).map(Integer::valueOf).toList();
    }

    /* ---------- manual mappers ---------- */
    private MedicationResponse toResponse(Medication med) {
        return MedicationResponse.builder()
                .id(med.getId())
                .patientId(med.getPatient().getId())
                .medicineName(med.getMedicineName())
                .dosage(med.getDosage())
                .timings(med.getTimings().stream()
                        .map(Medication.Timing::name)
                        .collect(java.util.stream.Collectors.toList()))
                .startDate(med.getStartDate())
                .endDate(med.getEndDate())
                .frequency(med.getFrequency().name())
                .customDays(splitInts(med.getCustomDays()))
                .reminder(med.getReminderEnabled())
                .notes(med.getNotes())
                .doctorName(med.getDoctorName())
                .clinicName(med.getClinicName())
                .createdAt(med.getCreatedAt())
                .updatedAt(med.getUpdatedAt())
                .build();
    }

    private DoseLogResponse toResponse(MedicationDoseLog log) {
        return DoseLogResponse.builder()
                .id(log.getId())
                .medicationId(log.getMedication().getId())
                .takenAt(log.getTakenAt())
                .timing(log.getTiming())
                .notes(log.getNotes())
                .build();
    }
}