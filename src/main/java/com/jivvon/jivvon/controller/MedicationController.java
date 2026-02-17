package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.*;
import com.jivvon.jivvon.service.MedicationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/medications")
@RequiredArgsConstructor
public class MedicationController {

    private final MedicationService medicationService;

    /* ---------- CREATE ---------- */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MedicationResponse create(
            @Valid @RequestBody MedicationRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return medicationService.create(request, userDetails.getUsername());
    }

    /* ---------- UPDATE ---------- */
    @PutMapping("/{medId}")
    public MedicationResponse update(
            @PathVariable(name = "medId") Long medId,
            @Valid @RequestBody MedicationRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return medicationService.update(medId, request, userDetails.getUsername());
    }

    /* ---------- SOFT STOP ---------- */
    @PatchMapping("/{medId}/stop")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void stop(
            @PathVariable(name = "medId") Long medId,
            @AuthenticationPrincipal UserDetails userDetails) {
        medicationService.stop(medId, userDetails.getUsername());
    }

    /* ---------- DELETE ---------- */
    @DeleteMapping("/{medId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable(name = "medId") Long medId,
            @AuthenticationPrincipal UserDetails userDetails) {
        medicationService.delete(medId, userDetails.getUsername());
    }

    /* ---------- LIST MY MEDICATIONS ---------- */
    /* GET /my               → all medications (default after submission)
       GET /my?status=ACTIVE → only active
       GET /my?status=PAST   → ended medications
       GET /my?status=UPCOMING → not yet started
       GET /my?date=2026-02-09 → active on that specific date (implies ACTIVE) */
    @GetMapping("/my")
    public List<MedicationResponse> listMyMedications(
            @RequestParam(name = "status", defaultValue = "ALL") MedicationStatus status,
            @RequestParam(name = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetails userDetails) {
        // If a date is provided without explicit status, default to ACTIVE for that date
        if (date != null && status == MedicationStatus.ALL) {
            status = MedicationStatus.ACTIVE;
        }
        return medicationService.listMyMedications(userDetails.getUsername(), status, date);
    }

    /* ---------- LIST FOR PATIENT ---------- */
    @GetMapping("/patients/{patientId}")
    public List<MedicationResponse> listForPatient(
            @PathVariable(name = "patientId") Long patientId,
            @RequestParam(name = "status", defaultValue = "ALL") MedicationStatus status,
            @RequestParam(name = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (date != null && status == MedicationStatus.ALL) {
            status = MedicationStatus.ACTIVE;
        }
        return medicationService.listForPatient(patientId, userDetails.getUsername(), status, date);
    }

    /* ---------- ALL DOSE HISTORY (cross-medication) ---------- */
    @GetMapping("/dose-history")
    public java.util.List<com.jivvon.jivvon.dto.DoseLogDetailResponse> allDoseHistory(
            @RequestParam(name = "from", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal UserDetails userDetails) {
        return medicationService.allDoseHistory(userDetails.getUsername(), from, to);
    }

    /* ---------- REMINDERS ---------- */
    @GetMapping("/reminders")
    public List<MedicationResponse> reminders(
            @RequestParam(name = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetails userDetails) {
        return medicationService.remindersFor(date == null ? LocalDate.now() : date);
    }

    /* ---------- SINGLE ---------- */
    @GetMapping("/{medId}")
    public MedicationResponse getSingle(
            @PathVariable(name = "medId") Long medId,
            @AuthenticationPrincipal UserDetails userDetails) {
        return medicationService.getSingle(medId, userDetails.getUsername());
    }

    /* ---------- MARK DOSE TAKEN ---------- */
    @PostMapping("/{medId}/doses")
    @ResponseStatus(HttpStatus.CREATED)
    public DoseLogResponse markDose(
            @PathVariable(name = "medId") Long medId,
            @Valid @RequestBody DoseLogRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return medicationService.markDose(medId, request, userDetails.getUsername());
    }

    /* ---------- DOSE HISTORY ---------- */
    @GetMapping("/{medId}/doses")
    public List<DoseLogResponse> doseHistory(
            @PathVariable(name = "medId") Long medId,
            @RequestParam(name = "from", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal UserDetails userDetails) {
        return medicationService.doseHistory(medId, userDetails.getUsername(), from, to);
    }

    /* ---------- DELETE DOSE LOG ---------- */
    @DeleteMapping("/doses/{doseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDose(
            @PathVariable(name = "doseId") Long doseId,
            @AuthenticationPrincipal UserDetails userDetails) {
        medicationService.deleteDose(doseId, userDetails.getUsername());
    }
}
