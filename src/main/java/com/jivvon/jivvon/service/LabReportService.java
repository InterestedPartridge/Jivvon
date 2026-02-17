package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.LabReportRequest;
import com.jivvon.jivvon.dto.LabReportResponse;
import com.jivvon.jivvon.entities.LabReport;
import com.jivvon.jivvon.repositories.LabReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabReportService {

    private final LabReportRepository labReportRepository;

    @Value("${file.upload-dir:./uploads/lab-reports}")
    private String uploadDir;

    @Transactional
    public LabReportResponse uploadLabReport(Long patientId, LabReportRequest request, MultipartFile file) throws IOException {
        // Create upload directory if it doesn't exist
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        // Generate unique filename
        String originalFilename = file.getOriginalFilename();
        String fileExtension = originalFilename != null && originalFilename.contains(".") 
                ? originalFilename.substring(originalFilename.lastIndexOf("."))
                : "";
        String filename = UUID.randomUUID().toString() + fileExtension;
        Path filePath = uploadPath.resolve(filename);

        // Save file
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        // Create lab report entity
        LabReport labReport = new LabReport();
        labReport.setPatientId(patientId);
        labReport.setReportName(request.getReportName());
        labReport.setTestDate(request.getTestDate());
        labReport.setLabName(request.getLabName());
        labReport.setDoctorName(request.getDoctorName());
        labReport.setCategory(request.getCategory());
        labReport.setFilePath(filename);
        labReport.setFileSize(file.getSize());
        labReport.setMimeType(file.getContentType());
        labReport.setStatus(LabReport.ReportStatus.READY);
        labReport.setNotes(request.getNotes());

        LabReport saved = labReportRepository.save(labReport);
        return LabReportResponse.fromEntity(saved);
    }

    public List<LabReportResponse> getAllLabReports(Long patientId) {
        return labReportRepository.findByPatientIdOrderByTestDateDesc(patientId)
                .stream()
                .map(LabReportResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<LabReportResponse> getLabReportsByCategory(Long patientId, LabReport.ReportCategory category) {
        return labReportRepository.findByPatientIdAndCategoryOrderByTestDateDesc(patientId, category)
                .stream()
                .map(LabReportResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<LabReportResponse> getLabReportsByDateRange(Long patientId, LocalDate startDate, LocalDate endDate) {
        return labReportRepository.findByPatientIdAndDateRange(patientId, startDate, endDate)
                .stream()
                .map(LabReportResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public LabReportResponse getLabReportById(Long id, Long patientId) {
        LabReport labReport = labReportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lab report not found"));

        if (!labReport.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to lab report");
        }

        return LabReportResponse.fromEntity(labReport);
    }

    public Resource downloadLabReport(Long id, Long patientId) throws MalformedURLException {
        LabReport labReport = labReportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lab report not found"));

        if (!labReport.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to lab report");
        }

        Path filePath = Paths.get(uploadDir).resolve(labReport.getFilePath());
        Resource resource = new UrlResource(filePath.toUri());

        if (resource.exists() && resource.isReadable()) {
            return resource;
        } else {
            throw new RuntimeException("File not found or not readable");
        }
    }

    @Transactional
    public LabReportResponse updateLabReport(Long id, Long patientId, LabReportRequest request) {
        LabReport labReport = labReportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lab report not found"));

        if (!labReport.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to lab report");
        }

        labReport.setReportName(request.getReportName());
        labReport.setTestDate(request.getTestDate());
        labReport.setLabName(request.getLabName());
        labReport.setDoctorName(request.getDoctorName());
        labReport.setCategory(request.getCategory());
        labReport.setNotes(request.getNotes());

        LabReport updated = labReportRepository.save(labReport);
        return LabReportResponse.fromEntity(updated);
    }

    public String getMimeType(Long id, Long patientId) {
        LabReport labReport = labReportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lab report not found"));

        if (!labReport.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to lab report");
        }

        String mimeType = labReport.getMimeType();
        if (mimeType == null || mimeType.isEmpty()) {
            // Determine from file extension
            String filePath = labReport.getFilePath().toLowerCase();
            if (filePath.endsWith(".pdf")) {
                return "application/pdf";
            } else if (filePath.endsWith(".png")) {
                return "image/png";
            } else if (filePath.endsWith(".jpg") || filePath.endsWith(".jpeg")) {
                return "image/jpeg";
            } else if (filePath.endsWith(".gif")) {
                return "image/gif";
            }
            return "application/octet-stream";
        }
        return mimeType;
    }

    @Transactional
    public void deleteLabReport(Long id, Long patientId) throws IOException {
        LabReport labReport = labReportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Lab report not found"));

        if (!labReport.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to lab report");
        }

        // Delete file from filesystem
        Path filePath = Paths.get(uploadDir).resolve(labReport.getFilePath());
        Files.deleteIfExists(filePath);

        // Delete database record
        labReportRepository.delete(labReport);
    }
}
