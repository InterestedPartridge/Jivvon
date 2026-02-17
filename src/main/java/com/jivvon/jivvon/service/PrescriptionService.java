package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.PrescriptionRequest;
import com.jivvon.jivvon.dto.PrescriptionResponse;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.Prescription;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.PrescriptionRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import com.jivvon.jivvon.storage.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final PatientRepository patientRepo;
    private final UserRepository userRepo;
    private final FileStorageService fileStorage;

    private final String uploadDir = "prescriptions";

    /* Upload a new prescription */
    @Transactional
    public PrescriptionResponse uploadPrescription(Long patientId, MultipartFile file, PrescriptionRequest meta, String prescriptionName, String callerEmail) throws IOException {
        Patient patient = patientRepo.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

        if (!patient.getAccountHolder().getEmail().equals(callerEmail))
            throw new AccessDeniedException("You can only upload to your own profile");

        Prescription p = Prescription.builder()
                .fileName("")
                .fileUrl("")
                .visitDate(meta.getVisitDate())
                .doctorName(meta.getDoctorName())
                .clinicName(meta.getClinicName())
                .patient(patient)
                .build();

        prescriptionRepository.save(p);

        String original = file.getOriginalFilename();
        String stored = fileStorage.uploadFile(file, uploadDir, patient.getId(), p.getId());
        String fileUrl = "/patients/" + patientId + "/prescriptions/" + stored;

        p.setFileName(original);
        p.setFileUrl(fileUrl);
        p.setFileSize(file.getSize());
        p.setMimeType(file.getContentType());
        if (prescriptionName != null && !prescriptionName.isBlank()) {
            p.setPrescriptionName(prescriptionName);
        }

        return toResponse(prescriptionRepository.save(p));
    }

    /* List all prescriptions for user */
    public List<PrescriptionResponse> list(String callerEmail) {
        Patient patient = getPatientByEmail(callerEmail);
        return prescriptionRepository.findByPatientOrderByVisitDateDesc(patient)
                .stream().map(this::toResponse).toList();
    }

    /* List prescriptions with date range filter */
    public List<PrescriptionResponse> listByDateRange(String callerEmail, LocalDateTime startDate, LocalDateTime endDate) {
        Patient patient = getPatientByEmail(callerEmail);
        return prescriptionRepository.findByPatientAndDateRange(patient, startDate, endDate)
                .stream().map(this::toResponse).toList();
    }

    /* Get prescription by ID */
    public PrescriptionResponse getById(Long presId, String callerEmail) {
        Prescription p = prescriptionRepository.findById(presId)
                .orElseThrow(() -> new RuntimeException("Prescription not found"));
        
        Patient patient = getPatientByEmail(callerEmail);
        if (!p.getPatient().getId().equals(patient.getId()))
            throw new RuntimeException("Unauthorized access to prescription");

        return toResponse(p);
    }

    /* Update prescription metadata */
    @Transactional
    public PrescriptionResponse update(Long presId, PrescriptionRequest request, String callerEmail) {
        Prescription p = prescriptionRepository.findById(presId)
                .orElseThrow(() -> new RuntimeException("Prescription not found"));
        
        Patient patient = getPatientByEmail(callerEmail);
        if (!p.getPatient().getId().equals(patient.getId()))
            throw new RuntimeException("Unauthorized access to prescription");

        if (request.getVisitDate() != null) p.setVisitDate(request.getVisitDate());
        if (request.getDoctorName() != null) p.setDoctorName(request.getDoctorName());
        if (request.getClinicName() != null) p.setClinicName(request.getClinicName());

        return toResponse(prescriptionRepository.save(p));
    }

    /* Delete prescription */
    @Transactional
    public void delete(Long presId, String callerEmail) throws IOException {
        Prescription p = prescriptionRepository.findById(presId)
                .orElseThrow(() -> new RuntimeException("Prescription not found"));
        
        Patient patient = getPatientByEmail(callerEmail);
        if (!p.getPatient().getId().equals(patient.getId()))
            throw new RuntimeException("Unauthorized access to prescription");

        // Delete file
        String stored = p.getFileUrl().substring(p.getFileUrl().lastIndexOf('/') + 1);
        fileStorage.deleteFile(stored, uploadDir);

        prescriptionRepository.delete(p);
    }

    /* Download prescription file */
    public ResponseEntity<Resource> downloadPrescription(Long presId, String callerEmail) throws IOException {
        Prescription p = prescriptionRepository.findById(presId)
                .orElseThrow(() -> new RuntimeException("Prescription not found"));

        Patient patient = getPatientByEmail(callerEmail);
        if (!p.getPatient().getId().equals(patient.getId()))
            throw new RuntimeException("Unauthorized access to prescription");

        Resource resource = fileStorage.loadFileAsResource(
                p.getFileUrl().substring(p.getFileUrl().lastIndexOf('/') + 1),
                uploadDir);
        
        // Determine content type from file extension
        String fileName = p.getFileName().toLowerCase();
        MediaType contentType = MediaType.APPLICATION_OCTET_STREAM;
        
        if (fileName.endsWith(".pdf")) {
            contentType = MediaType.APPLICATION_PDF;
        } else if (fileName.endsWith(".png")) {
            contentType = MediaType.IMAGE_PNG;
        } else if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) {
            contentType = MediaType.IMAGE_JPEG;
        } else if (fileName.endsWith(".gif")) {
            contentType = MediaType.parseMediaType("image/gif");
        } else if (fileName.endsWith(".webp")) {
            contentType = MediaType.parseMediaType("image/webp");
        }
        
        return ResponseEntity.ok()
                .contentType(contentType)
                .header("Content-Disposition", "attachment; filename=\"" + p.getFileName() + "\"")
                .body(resource);
    }

    /* View prescription file (inline) */
    public ResponseEntity<Resource> viewFile(Long presId, String callerEmail) throws IOException {
        Prescription p = prescriptionRepository.findById(presId)
                .orElseThrow(() -> new RuntimeException("Prescription not found"));

        Patient patient = getPatientByEmail(callerEmail);
        if (!p.getPatient().getId().equals(patient.getId()))
            throw new RuntimeException("Unauthorized access to prescription");

        String stored = p.getFileUrl().substring(p.getFileUrl().lastIndexOf('/') + 1);
        Resource resource = fileStorage.loadFileAsResource(stored, uploadDir);
        
        // Determine content type from file extension
        String fileName = p.getFileName().toLowerCase();
        MediaType contentType = MediaType.APPLICATION_OCTET_STREAM;
        
        if (fileName.endsWith(".pdf")) {
            contentType = MediaType.APPLICATION_PDF;
        } else if (fileName.endsWith(".png")) {
            contentType = MediaType.IMAGE_PNG;
        } else if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) {
            contentType = MediaType.IMAGE_JPEG;
        } else if (fileName.endsWith(".gif")) {
            contentType = MediaType.IMAGE_GIF;
        }
        
        return ResponseEntity.ok()
                .contentType(contentType)
                .header("Content-Disposition", "inline; filename=\"" + p.getFileName() + "\"")
                .body(resource);
    }

    /* Helper: Get patient from email */
    private Patient getPatientByEmail(String email) {
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return patientRepo.findByAccountHolder(user)
                .orElseThrow(() -> new RuntimeException("Patient not found"));
    }

    private PrescriptionResponse toResponse(Prescription p) {
        return PrescriptionResponse.builder()
                .id(p.getId())
                .fileName(p.getFileName())
                .prescriptionName(p.getPrescriptionName())
                .fileUrl(p.getFileUrl())
                .visitDate(p.getVisitDate())
                .doctorName(p.getDoctorName())
                .clinicName(p.getClinicName())
                .fileSize(p.getFileSize())
                .mimeType(p.getMimeType())
                .build();
    }
}