package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.LabReportRequest;
import com.jivvon.jivvon.dto.LabReportResponse;
import com.jivvon.jivvon.entities.LabReport;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import com.jivvon.jivvon.service.LabReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/lab-reports")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class LabReportController {

    private final LabReportService labReportService;
    private final UserRepository userRepository;
    private final PatientRepository patientRepository;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LabReportResponse> uploadLabReport(
            @RequestParam("file") MultipartFile file,
            @RequestParam("reportName") String reportName,
            @RequestParam("testDate") String testDate,
            @RequestParam(value = "labName", required = false) String labName,
            @RequestParam(value = "doctorName", required = false) String doctorName,
            @RequestParam("category") LabReport.ReportCategory category,
            @RequestParam(value = "notes", required = false) String notes,
            Authentication authentication) throws IOException {
        
        Long patientId = getPatientIdFromAuth(authentication);
        
        // Validate date is not in the future
        LocalDate parsedDate = LocalDate.parse(testDate);
        if (parsedDate.isAfter(LocalDate.now())) {
            return ResponseEntity.badRequest().build();
        }
        
        LabReportRequest request = new LabReportRequest();
        request.setReportName(reportName);
        request.setTestDate(parsedDate.atTime(com.jivvon.jivvon.util.DateTimeUtils.nowIST().toLocalTime()));
        request.setLabName(labName);
        request.setDoctorName(doctorName);
        request.setCategory(category);
        request.setNotes(notes);

        LabReportResponse response = labReportService.uploadLabReport(patientId, request, file);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<LabReportResponse>> getAllLabReports(
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "endDate", required = false) String endDate,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        
        List<LabReportResponse> reports;
        if (startDate != null && endDate != null) {
            LocalDate start = LocalDate.parse(startDate);
            LocalDate end = LocalDate.parse(endDate);
            reports = labReportService.getLabReportsByDateRange(patientId, start, end);
        } else {
            reports = labReportService.getAllLabReports(patientId);
        }
        return ResponseEntity.ok(reports);
    }

    @GetMapping("/category/{category}")
    public ResponseEntity<List<LabReportResponse>> getLabReportsByCategory(
            @PathVariable("category") LabReport.ReportCategory category,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        List<LabReportResponse> reports = labReportService.getLabReportsByCategory(patientId, category);
        return ResponseEntity.ok(reports);
    }

    @GetMapping("/{id}")
    public ResponseEntity<LabReportResponse> getLabReportById(
            @PathVariable("id") Long id,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        LabReportResponse report = labReportService.getLabReportById(id, patientId);
        return ResponseEntity.ok(report);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadLabReport(
            @PathVariable("id") Long id,
            Authentication authentication) throws MalformedURLException {
        Long patientId = getPatientIdFromAuth(authentication);
        Resource resource = labReportService.downloadLabReport(id, patientId);
        String mimeType = labReportService.getMimeType(id, patientId);
        
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(mimeType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }

    @GetMapping("/{id}/view")
    public ResponseEntity<Resource> viewLabReport(
            @PathVariable("id") Long id,
            Authentication authentication) throws MalformedURLException {
        Long patientId = getPatientIdFromAuth(authentication);
        Resource resource = labReportService.downloadLabReport(id, patientId);
        String mimeType = labReportService.getMimeType(id, patientId);
        
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(mimeType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }

    @PutMapping("/{id}")
    public ResponseEntity<LabReportResponse> updateLabReport(
            @PathVariable("id") Long id,
            @RequestBody LabReportRequest request,
            Authentication authentication) {
        Long patientId = getPatientIdFromAuth(authentication);
        LabReportResponse response = labReportService.updateLabReport(id, patientId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLabReport(
            @PathVariable("id") Long id,
            Authentication authentication) throws IOException {
        Long patientId = getPatientIdFromAuth(authentication);
        labReportService.deleteLabReport(id, patientId);
        return ResponseEntity.noContent().build();
    }

    private Long getPatientIdFromAuth(Authentication authentication) {
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Patient patient = patientRepository.findByAccountHolderId(user.getId())
                .orElseThrow(() -> new RuntimeException("Patient profile not found"));
        return patient.getId();
    }
}
