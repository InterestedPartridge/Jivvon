package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.PrescriptionRequest;
import com.jivvon.jivvon.dto.PrescriptionResponse;
import com.jivvon.jivvon.service.PrescriptionService;
import com.jivvon.jivvon.util.DateTimeUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import org.springframework.core.io.Resource;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/v1/patients/prescriptions")
public class PrescriptionController {

    private final PrescriptionService prescriptionService;

    /* Upload prescription - multipart */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload a new prescription")
    public ResponseEntity<PrescriptionResponse> uploadPrescription(
            @RequestPart("file") MultipartFile file,
            @RequestParam("patientId") Long patientId,
            @RequestParam("clinicName") String clinicName,
            @RequestParam("doctorName") String doctorName,
            @RequestParam("visitDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate visitDate,
            @RequestParam(value = "prescriptionName", required = false) String prescriptionName,
            Principal principal
    ) throws IOException {
        // Validate date is not in the future
        if (visitDate.isAfter(LocalDate.now())) {
            return ResponseEntity.badRequest().build();
        }
        
        // Convert LocalDate to LocalDateTime using current IST time
        LocalTime currentTime = DateTimeUtils.nowIST().toLocalTime();
        LocalDateTime visitDateTime = visitDate.atTime(currentTime);
        
        PrescriptionRequest dto = new PrescriptionRequest(patientId, visitDateTime, doctorName, clinicName);
        PrescriptionResponse response = prescriptionService.uploadPrescription(patientId, file, dto, prescriptionName, principal.getName());
        return ResponseEntity.ok(response);
    }

    /* List all prescriptions with optional date range filter */
    @GetMapping
    @Operation(summary = "List all prescriptions with optional date range filter")
    public List<PrescriptionResponse> getAllPrescriptions(
            @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(value = "endDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            Principal principal) {
        if (startDate != null && endDate != null) {
            LocalDateTime startDateTime = DateTimeUtils.toISTDateTime(startDate);
            LocalDateTime endDateTime = DateTimeUtils.toISTDateTime(endDate).withHour(23).withMinute(59).withSecond(59);
            return prescriptionService.listByDateRange(principal.getName(), startDateTime, endDateTime);
        }
        return prescriptionService.list(principal.getName());
    }

    /* Get prescription by ID */
    @GetMapping("/{id}")
    @Operation(summary = "Get a prescription by ID")
    public PrescriptionResponse getPrescriptionById(
            @PathVariable("id") Long id,
            Principal principal) {
        return prescriptionService.getById(id, principal.getName());
    }

    /* View prescription file (inline) */
    @GetMapping("/{id}/view")
    @Operation(summary = "View a prescription file by ID")
    public ResponseEntity<Resource> viewPrescription(
            @PathVariable("id") Long id,
            Principal principal) throws IOException {
        return prescriptionService.viewFile(id, principal.getName());
    }

    /* Download prescription file */
    @GetMapping("/{id}/download")
    @Operation(summary = "Download a prescription file by ID")
    public ResponseEntity<Resource> downloadPrescription(
            @PathVariable("id") Long id,
            Principal principal) throws IOException {
        return prescriptionService.downloadPrescription(id, principal.getName());
    }

    /* Update prescription metadata */
    @PutMapping("/{id}")
    @Operation(summary = "Update prescription metadata")
    public PrescriptionResponse updatePrescription(
            @PathVariable("id") Long id,
            @RequestBody PrescriptionRequest request,
            Principal principal) {
        return prescriptionService.update(id, request, principal.getName());
    }

    /* Delete prescription */
    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a prescription")
    public ResponseEntity<Void> deletePrescription(
            @PathVariable("id") Long id,
            Principal principal) throws IOException {
        prescriptionService.delete(id, principal.getName());
        return ResponseEntity.noContent().build();
    }
}
