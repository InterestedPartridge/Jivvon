package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.entities.OtherDocument;
import com.jivvon.jivvon.repositories.OtherDocumentRepository;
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
@RequestMapping("/api/v1/other-documents")
@RequiredArgsConstructor
public class OtherDocumentController {

    private final OtherDocumentRepository otherDocumentRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;

    private static final String UPLOAD_DIR = "uploads/other-documents";

    private Long getPatientIdFromAuth(Authentication auth) {
        String email = auth.getName();
        var user = userRepository.findByEmail(email).orElseThrow();
        var patient = patientRepository.findByAccountHolderId(user.getId()).orElseThrow();
        return patient.getId();
    }

    @GetMapping
    public ResponseEntity<List<OtherDocument>> list(
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "endDate", required = false) String endDate,
            Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        if (startDate != null && endDate != null) {
            LocalDate start = LocalDate.parse(startDate);
            LocalDate end = LocalDate.parse(endDate);
            return ResponseEntity.ok(otherDocumentRepository.findByPatientIdAndDateRange(patientId, start, end));
        }
        return ResponseEntity.ok(otherDocumentRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OtherDocument> get(@PathVariable("id") Long id, Authentication auth) {
        Long patientId = getPatientIdFromAuth(auth);
        return otherDocumentRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<OtherDocument> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("documentName") String documentName,
            @RequestParam(value = "documentDate", required = false) String documentDate,
            @RequestParam(value = "documentType", required = false) String documentType,
            @RequestParam(value = "sourceName", required = false) String sourceName,
            @RequestParam(value = "notes", required = false) String notes,
            Authentication auth) throws IOException {

        Long patientId = getPatientIdFromAuth(auth);

        // Validate date is not in the future
        LocalDate parsedDate = documentDate != null && !documentDate.isEmpty() 
                ? LocalDate.parse(documentDate) 
                : LocalDate.now();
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
        OtherDocument document = OtherDocument.builder()
                .patientId(patientId)
                .documentName(documentName)
                .documentDate(parsedDate.atTime(com.jivvon.jivvon.util.DateTimeUtils.nowIST().toLocalTime()))
                .documentType(documentType)
                .sourceName(sourceName)
                .filePath(filePath.toString())
                .fileSize(file.getSize())
                .mimeType(file.getContentType())
                .notes(notes)
                .build();

        return ResponseEntity.ok(otherDocumentRepository.save(document));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        OtherDocument document = otherDocumentRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Document not found"));

        Path filePath = Paths.get(document.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(document.getMimeType() != null ? document.getMimeType() : "application/octet-stream"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filePath.getFileName() + "\"")
                .body(resource);
    }

    @GetMapping("/{id}/view")
    public ResponseEntity<Resource> view(@PathVariable("id") Long id, Authentication auth) throws IOException {
        Long patientId = getPatientIdFromAuth(auth);
        OtherDocument document = otherDocumentRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Document not found"));

        Path filePath = Paths.get(document.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        String mimeType = document.getMimeType() != null ? document.getMimeType() : getMimeTypeFromPath(filePath.toString());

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
        OtherDocument document = otherDocumentRepository.findById(id)
                .filter(d -> d.getPatientId().equals(patientId))
                .orElseThrow(() -> new RuntimeException("Document not found"));

        // Delete file
        Path filePath = Paths.get(document.getFilePath());
        Files.deleteIfExists(filePath);

        otherDocumentRepository.delete(document);
        return ResponseEntity.noContent().build();
    }
}
