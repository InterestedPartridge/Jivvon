package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.GlobalSearchResponse;
import com.jivvon.jivvon.dto.GlobalSearchResponse.PageResult;
import com.jivvon.jivvon.dto.GlobalSearchResponse.SearchResultItem;
import com.jivvon.jivvon.entities.*;
import com.jivvon.jivvon.repositories.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SearchService {

    private final MedicationRepository medicationRepository;
    private final AppointmentRepository appointmentRepository;
    private final LabReportRepository labReportRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final VitalSignRepository vitalSignRepository;
    private final VaccinationRecordRepository vaccinationRecordRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    private static final int MAX_RESULTS_PER_CATEGORY = 5;
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("MMM d, yyyy");

    /* ====== Static page definitions ====== */
    private static final List<PageDef> PAGES = List.of(
            new PageDef("Dashboard",    "/dashboard",    "dashboard",   List.of("dashboard", "home", "overview")),
            new PageDef("Vitals",       "/vitals",       "activity",    List.of("vitals", "blood pressure", "heart rate", "weight", "temperature", "oxygen", "sugar")),
            new PageDef("Documents",    "/documents",    "file-text",   List.of("documents", "doc", "discharge", "insurance", "other")),
            new PageDef("Appointments", "/appointments", "calendar",    List.of("appointments", "appointment", "doctor", "clinic", "visit")),
            new PageDef("Medications",  "/medications",  "pill",        List.of("medications", "medication", "medicine", "med", "pill", "dose", "drug")),
            new PageDef("Family",       "/family",       "users",       List.of("family", "member", "invite")),
            new PageDef("Lab Reports",  "/documents",    "flask",       List.of("lab", "report", "blood test", "urine", "imaging", "biopsy")),
            new PageDef("Prescriptions","/documents",    "prescription",List.of("prescription", "rx")),
            new PageDef("Vaccinations", "/documents",    "syringe",     List.of("vaccination", "vaccine", "immunization")),
            new PageDef("Profile",      "/profile",      "user",        List.of("profile", "account", "settings")),
            new PageDef("Reminders",    "/medications",  "bell",        List.of("reminder", "remind", "notification", "alert"))
    );

    public GlobalSearchResponse search(String query, String callerEmail) {
        if (query == null || query.trim().length() < 2) {
            return GlobalSearchResponse.builder()
                    .pages(List.of()).medications(List.of()).appointments(List.of())
                    .labReports(List.of()).prescriptions(List.of()).vitals(List.of())
                    .vaccinations(List.of()).documents(List.of())
                    .build();
        }

        String q = query.trim();
        String qLower = q.toLowerCase();

        // 1. Match pages
        List<PageResult> pageResults = PAGES.stream()
                .filter(p -> p.name.toLowerCase().contains(qLower) ||
                        p.keywords.stream().anyMatch(k -> k.contains(qLower) || qLower.contains(k)))
                .map(p -> PageResult.builder().name(p.name).path(p.path).icon(p.icon).build())
                .collect(Collectors.toList());

        // 2. Get patient for DB queries
        User user = userRepository.findByEmail(callerEmail).orElse(null);
        Patient patient = user != null ? patientRepository.findByAccountHolder(user).orElse(null) : null;

        if (patient == null) {
            return GlobalSearchResponse.builder()
                    .pages(pageResults).medications(List.of()).appointments(List.of())
                    .labReports(List.of()).prescriptions(List.of()).vitals(List.of())
                    .vaccinations(List.of()).documents(List.of())
                    .build();
        }

        Long patientId = patient.getId();

        // 3. Search each entity type
        List<SearchResultItem> medications = medicationRepository.searchByPatient(patient, q)
                .stream().limit(MAX_RESULTS_PER_CATEGORY)
                .map(m -> SearchResultItem.builder()
                        .id(m.getId())
                        .title(m.getMedicineName())
                        .subtitle(m.getDosage() + " • " + m.getFrequency().name())
                        .category("medication")
                        .path("/medications")
                        .build())
                .toList();

        List<SearchResultItem> appointments = appointmentRepository.searchByPatientId(patientId, q)
                .stream().limit(MAX_RESULTS_PER_CATEGORY)
                .map(a -> SearchResultItem.builder()
                        .id(a.getId())
                        .title("Dr. " + (a.getDoctorName() != null ? a.getDoctorName() : "Unknown"))
                        .subtitle((a.getSpecialty() != null ? a.getSpecialty() : "") +
                                (a.getAppointmentDate() != null ? " • " + a.getAppointmentDate().format(DATE_FMT) : ""))
                        .category("appointment")
                        .path("/appointments")
                        .build())
                .toList();

        List<SearchResultItem> labReports = labReportRepository.searchByPatientId(patientId, q)
                .stream().limit(MAX_RESULTS_PER_CATEGORY)
                .map(l -> SearchResultItem.builder()
                        .id(l.getId())
                        .title(l.getReportName())
                        .subtitle((l.getLabName() != null ? l.getLabName() : "") +
                                (l.getTestDate() != null ? " • " + l.getTestDate().format(DATE_FMT) : ""))
                        .category("labReport")
                        .path("/documents")
                        .build())
                .toList();

        List<SearchResultItem> prescriptions = prescriptionRepository.searchByPatient(patient, q)
                .stream().limit(MAX_RESULTS_PER_CATEGORY)
                .map(p -> SearchResultItem.builder()
                        .id(p.getId())
                        .title(p.getDoctorName() != null ? "Dr. " + p.getDoctorName() : p.getFileName())
                        .subtitle((p.getClinicName() != null ? p.getClinicName() : "") +
                                (p.getVisitDate() != null ? " • " + p.getVisitDate().format(DATE_FMT) : ""))
                        .category("prescription")
                        .path("/documents")
                        .build())
                .toList();

        List<SearchResultItem> vitals = vitalSignRepository.searchByPatientId(patientId, q)
                .stream().limit(MAX_RESULTS_PER_CATEGORY)
                .map(v -> SearchResultItem.builder()
                        .id(v.getId())
                        .title(formatVitalType(v.getVitalType().name()))
                        .subtitle(v.getValue() + (v.getUnit() != null ? " " + v.getUnit() : "") +
                                (v.getRecordedAt() != null ? " • " + v.getRecordedAt().format(DATE_FMT) : ""))
                        .category("vital")
                        .path("/vitals")
                        .build())
                .toList();

        List<SearchResultItem> vaccinations = vaccinationRecordRepository.searchByPatientId(patientId, q)
                .stream().limit(MAX_RESULTS_PER_CATEGORY)
                .map(v -> SearchResultItem.builder()
                        .id(v.getId())
                        .title(v.getVaccineName())
                        .subtitle((v.getClinicName() != null ? v.getClinicName() : "") +
                                (v.getVaccinationDate() != null ? " • " + v.getVaccinationDate().format(DATE_FMT) : ""))
                        .category("vaccination")
                        .path("/documents")
                        .build())
                .toList();

        return GlobalSearchResponse.builder()
                .pages(pageResults)
                .medications(medications)
                .appointments(appointments)
                .labReports(labReports)
                .prescriptions(prescriptions)
                .vitals(vitals)
                .vaccinations(vaccinations)
                .documents(List.of()) // future: discharge summaries, insurance, etc.
                .build();
    }

    /* ---- helpers ---- */
    private String formatVitalType(String enumName) {
        return enumName.replace('_', ' ').toLowerCase()
                .replaceFirst(".", String.valueOf(Character.toUpperCase(enumName.charAt(0))));
    }

    private record PageDef(String name, String path, String icon, List<String> keywords) {}
}
