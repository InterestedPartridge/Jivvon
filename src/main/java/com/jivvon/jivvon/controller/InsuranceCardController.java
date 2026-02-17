package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.entities.InsuranceCard;
import com.jivvon.jivvon.repositories.InsuranceCardRepository;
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
@RequestMapping("/api/v1/insurance-cards")
@RequiredArgsConstructor
public class InsuranceCardController {

    private final InsuranceCardRepository insuranceRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    private static final String UPLOAD_DIR = "uploads/insurance";

    private Long getPatientIdFromAuth(Authentication auth) {
        String email = auth.getName();
        var user = userRepository.findByEmail(email).orElseThrow();
        var patient = patientRepository.findByAccountHolderId(user.getId()).orElseThrow();
        return patient.getId();
    }

    @GetMapping
    public ResponseEntity<List<InsuranceCard>> list(
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "endDate", required = false) String endDate,
            Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        if (startDate != null && endDate != null) {
            LocalDate start = LocalDate.parse(startDate);
            LocalDate end = LocalDate.parse(endDate);
            return ResponseEntity.ok(insuranceRepository.findByPatientIdAndDateRange(patientId, start, end));
        }
        return ResponseEntity.ok(insuranceRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InsuranceCard> get(@PathVariable("id") Long id, Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        return insuranceRepository.findById(id)
                .filter(i -> i.getPatientId().equals(patientId))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<InsuranceCard> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("providerName") String providerName,
            @RequestParam(value = "policyNumber", required = false) String policyNumber,
            @RequestParam(value = "memberId", required = false) String memberId,
            @RequestParam(value = "groupNumber", required = false) String groupNumber,
            @RequestParam(value = "planType", required = false) String planType,
            @RequestParam(value = "validFrom", required = false) String validFrom,
            @RequestParam(value = "validUntil", required = false) String validUntil,
            @RequestParam(value = "notes", required = false) String notes,
            Authentication auth) throws IOException {

        Long patientId = getPatientIdFromAuth(auth);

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
        InsuranceCard card = InsuranceCard.builder()
                .patientId(patientId)
                .providerName(providerName)
                .policyNumber(policyNumber)
                .memberId(memberId)
                .groupNumber(groupNumber)
                .planType(planType)
                .validFrom(validFrom != null && !validFrom.isEmpty() ? LocalDate.parse(validFrom) : null)
                .validUntil(validUntil != null && !validUntil.isEmpty() ? LocalDate.parse(validUntil) : null)
                .filePath(filePath.toString())
                .fileSize(file.getSize())
                .mimeType(file.getContentType())
                .notes(notes)
                .build();

        return ResponseEntity.ok(insuranceRepository.save(card));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        InsuranceCard card = insuranceRepository.findById(id)
                .filter(i -> i.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Insurance card not found"));

        Path filePath = Paths.get(card.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(card.getMimeType() != null ? card.getMimeType() : "application/octet-stream"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filePath.getFileName() + "\"")
                .body(resource);
    }

    @GetMapping("/{id}/view")
    public ResponseEntity<Resource> view(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        InsuranceCard card = insuranceRepository.findById(id)
                .filter(i -> i.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Insurance card not found"));

        Path filePath = Paths.get(card.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        String mimeType = card.getMimeType() != null ? card.getMimeType() : getMimeTypeFromPath(filePath.toString());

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
        InsuranceCard card = insuranceRepository.findById(id)
                .filter(i -> i.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Insurance card not found"));

        // Delete file
        Path filePath = Paths.get(card.getFilePath());
        Files.deleteIfExists(filePath);

        insuranceRepository.delete(card);
        return ResponseEntity.noContent().build();
    }
}
