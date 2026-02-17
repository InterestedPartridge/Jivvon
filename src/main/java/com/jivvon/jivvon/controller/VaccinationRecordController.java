package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.entities.VaccinationRecord;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.repositories.VaccinationRecordRepository;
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
@RequestMapping("/api/v1/vaccinations")
@RequiredArgsConstructor
public class VaccinationRecordController {

    private final VaccinationRecordRepository vaccinationRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    private static final String UPLOAD_DIR = "uploads/vaccinations";

    private Long getPatientIdFromAuth(Authentication auth) {
        String email = auth.getName();
        var user = userRepository.findByEmail(email).orElseThrow();
        var patient = patientRepository.findByAccountHolderId(user.getId()).orElseThrow();
        return patient.getId();
    }

    @GetMapping
    public ResponseEntity<List<VaccinationRecord>> list(
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "endDate", required = false) String endDate,
            Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        if (startDate != null && endDate != null) {
            LocalDate start = LocalDate.parse(startDate);
            LocalDate end = LocalDate.parse(endDate);
            return ResponseEntity.ok(vaccinationRepository.findByPatientIdAndDateRange(patientId, start, end));
        }
        return ResponseEntity.ok(vaccinationRepository.findByPatientIdOrderByVaccinationDateDesc(patientId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<VaccinationRecord> get(@PathVariable("id") Long id, Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        return vaccinationRepository.findById(id)
                .filter(v -> v.getPatientId().equals(patientId))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<VaccinationRecord> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("vaccineName") String vaccineName,
            @RequestParam("vaccinationDate") String vaccinationDate,
            @RequestParam(value = "doseNumber", required = false) Integer doseNumber,
            @RequestParam(value = "totalDoses", required = false) Integer totalDoses,
            @RequestParam(value = "administeredBy", required = false) String administeredBy,
            @RequestParam(value = "clinicName", required = false) String clinicName,
            @RequestParam(value = "batchNumber", required = false) String batchNumber,
            @RequestParam(value = "nextDoseDate", required = false) String nextDoseDate,
            @RequestParam(value = "notes", required = false) String notes,
            Authentication auth) throws IOException {

        Long patientId = getPatientIdFromAuth(auth);

        // Validate date is not in the future
        LocalDate parsedDate = LocalDate.parse(vaccinationDate);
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

        // Create record
        VaccinationRecord record = VaccinationRecord.builder()
                .patientId(patientId)
                .vaccineName(vaccineName)
                .vaccinationDate(parsedDate.atTime(com.jivvon.jivvon.util.DateTimeUtils.nowIST().toLocalTime()))
                .doseNumber(doseNumber)
                .totalDoses(totalDoses)
                .administeredBy(administeredBy)
                .clinicName(clinicName)
                .batchNumber(batchNumber)
                .nextDoseDate(nextDoseDate != null && !nextDoseDate.isEmpty() ? LocalDate.parse(nextDoseDate).atTime(com.jivvon.jivvon.util.DateTimeUtils.nowIST().toLocalTime()) : null)
                .filePath(filePath.toString())
                .fileSize(file.getSize())
                .mimeType(file.getContentType())
                .notes(notes)
                .build();

        return ResponseEntity.ok(vaccinationRepository.save(record));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        VaccinationRecord record = vaccinationRepository.findById(id)
                .filter(v -> v.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Vaccination record not found"));

        Path filePath = Paths.get(record.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(record.getMimeType() != null ? record.getMimeType() : "application/octet-stream"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filePath.getFileName() + "\"")
                .body(resource);
    }

    @GetMapping("/{id}/view")
    public ResponseEntity<Resource> view(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        VaccinationRecord record = vaccinationRepository.findById(id)
                .filter(v -> v.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Vaccination record not found"));

        Path filePath = Paths.get(record.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        String mimeType = record.getMimeType() != null ? record.getMimeType() : getMimeTypeFromPath(filePath.toString());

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
        VaccinationRecord record = vaccinationRepository.findById(id)
                .filter(v -> v.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Vaccination record not found"));

        // Delete file
        Path filePath = Paths.get(record.getFilePath());
        Files.deleteIfExists(filePath);

        vaccinationRepository.delete(record);
        return ResponseEntity.noContent().build();
    }
}
