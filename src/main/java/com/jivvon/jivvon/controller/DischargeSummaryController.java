package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.entities.DischargeSummary;
import com.jivvon.jivvon.repositories.DischargeSummaryRepository;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/discharge-summaries")
@RequiredArgsConstructor
public class DischargeSummaryController {

    private final DischargeSummaryRepository dischargeSummaryRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    private static final String UPLOAD_DIR = "uploads/discharge-summaries";

    private Long getPatientIdFromAuth(Authentication auth) {
        String email = auth.getName();
        var user = userRepository.findByEmail(email).orElseThrow();
        var patient = patientRepository.findByAccountHolderId(user.getId()).orElseThrow();
        return patient.getId();
    }

    @GetMapping
    public ResponseEntity<List<DischargeSummary>> list(
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "endDate", required = false) String endDate,
            Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        if (startDate != null && endDate != null) {
            LocalDate start = LocalDate.parse(startDate);
            LocalDate end = LocalDate.parse(endDate);
            return ResponseEntity.ok(dischargeSummaryRepository.findByPatientIdAndDateRange(patientId, start, end));
        }
        return ResponseEntity.ok(dischargeSummaryRepository.findByPatientIdOrderByDischargeDateDesc(patientId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DischargeSummary> get(@PathVariable("id") Long id, Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        return dischargeSummaryRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DischargeSummary> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("hospitalName") String hospitalName,
            @RequestParam("dischargeDate") String dischargeDate,
            @RequestParam(value = "admissionDate", required = false) String admissionDate,
            @RequestParam(value = "doctorName", required = false) String doctorName,
            @RequestParam(value = "diagnosis", required = false) String diagnosis,
            @RequestParam(value = "treatmentSummary", required = false) String treatmentSummary,
            @RequestParam(value = "followUpDate", required = false) String followUpDate,
            @RequestParam(value = "notes", required = false) String notes,
            Authentication auth) throws IOException {

        Long patientId = getPatientIdFromAuth(auth);

        // Validate date is not in the future
        LocalDate parsedDate = LocalDate.parse(dischargeDate);
        if (parsedDate.isAfter(LocalDate.now())) {
            return ResponseEntity.badRequest().build();
        }

        // Create upload directory
        Path uploadPath = Paths.get(UPLOAD_DIR, patientId.toString());
        Files.createDirectories(uploadPath);

        // Generate unique filename
        String originalFilename = file.getOriginalFilename();
        String extension = originalFilename != null ? originalFilename.substring(originalFilename.lastIndexOf(".")) : ".pdf";
        String newFilename = UUID.randomUUID().toString() + extension;
        Path filePath = uploadPath.resolve(newFilename);

        // Save file
        Files.copy(file.getInputStream(), filePath);

        // Create record - convert LocalDate to LocalDateTime in IST
        DischargeSummary summary = DischargeSummary.builder()
                .patientId(patientId)
                .hospitalName(hospitalName)
                .dischargeDate(parsedDate.atTime(com.jivvon.jivvon.util.DateTimeUtils.nowIST().toLocalTime()))
                .admissionDate(admissionDate != null && !admissionDate.isEmpty() ? LocalDate.parse(admissionDate).atTime(com.jivvon.jivvon.util.DateTimeUtils.nowIST().toLocalTime()) : null)
                .doctorName(doctorName)
                .diagnosis(diagnosis)
                .treatmentSummary(treatmentSummary)
                .followUpDate(followUpDate != null && !followUpDate.isEmpty() ? LocalDate.parse(followUpDate).atTime(com.jivvon.jivvon.util.DateTimeUtils.nowIST().toLocalTime()) : null)
                .filePath(filePath.toString())
                .fileSize(file.getSize())
                .mimeType(file.getContentType())
                .notes(notes)
                .build();

        return ResponseEntity.ok(dischargeSummaryRepository.save(summary));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        DischargeSummary summary = dischargeSummaryRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Discharge summary not found"));

        Path filePath = Paths.get(summary.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(summary.getMimeType() != null ? summary.getMimeType() : "application/octet-stream"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filePath.getFileName() + "\"")
                .body(resource);
    }

    @GetMapping("/{id}/view")
    public ResponseEntity<Resource> view(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        DischargeSummary summary = dischargeSummaryRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Discharge summary not found"));

        Path filePath = Paths.get(summary.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        String mimeType = summary.getMimeType() != null ? summary.getMimeType() : getMimeTypeFromPath(filePath.toString());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(mimeType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filePath.getFileName() + "\"")
                .body(resource);
    }

    private String getMimeTypeFromPath(String filePath) {
        String lower = filePath.toLowerCase();
        if (lower.endsWith(".pdf")) return "application/pdf";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif")) return "image/gif";
        return "application/octet-stream";
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        DischargeSummary summary = dischargeSummaryRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Discharge summary not found"));

        // Delete file
        Path filePath = Paths.get(summary.getFilePath());
        Files.deleteIfExists(filePath);

        dischargeSummaryRepository.delete(summary);
        return ResponseEntity.noContent().build();
    }
}
