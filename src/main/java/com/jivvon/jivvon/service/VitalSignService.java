package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.VitalSignRequest;
import com.jivvon.jivvon.dto.VitalSignResponse;
import com.jivvon.jivvon.entities.VitalSign;
import com.jivvon.jivvon.repositories.VitalSignRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VitalSignService {

    private final VitalSignRepository vitalSignRepository;

    @Transactional
    public VitalSignResponse addVitalSign(Long patientId, VitalSignRequest request) {
        VitalSign vitalSign = new VitalSign();
        vitalSign.setPatientId(patientId);
        vitalSign.setVitalType(request.getVitalType());
        vitalSign.setValue(request.getValue());
        vitalSign.setUnit(request.getUnit());
        vitalSign.setRecordedAt(request.getRecordedAt() != null ? request.getRecordedAt() : LocalDateTime.now());
        vitalSign.setNotes(request.getNotes());

        VitalSign saved = vitalSignRepository.save(vitalSign);
        return VitalSignResponse.fromEntity(saved);
    }

    public List<VitalSignResponse> getAllVitalsByPatient(Long patientId) {
        return vitalSignRepository.findByPatientIdOrderByRecordedAtDesc(patientId)
                .stream()
                .map(VitalSignResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<VitalSignResponse> getVitalsByType(Long patientId, VitalSign.VitalType vitalType) {
        return vitalSignRepository.findByPatientIdAndVitalTypeOrderByRecordedAtDesc(patientId, vitalType)
                .stream()
                .map(VitalSignResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<VitalSignResponse> getLatestVitals(Long patientId) {
        return vitalSignRepository.findLatestVitalsByPatientId(patientId)
                .stream()
                .map(VitalSignResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<VitalSignResponse> getVitalsByDateRange(Long patientId, LocalDateTime startDate, LocalDateTime endDate) {
        return vitalSignRepository.findByPatientIdAndDateRange(patientId, startDate, endDate)
                .stream()
                .map(VitalSignResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteVitalSign(Long id, Long patientId) {
        VitalSign vitalSign = vitalSignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vital sign not found"));
        
        if (!vitalSign.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized access to vital sign");
        }
        
        vitalSignRepository.delete(vitalSign);
    }
}
