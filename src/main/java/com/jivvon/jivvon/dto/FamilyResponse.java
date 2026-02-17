package com.jivvon.jivvon.dto;

import com.jivvon.jivvon.entities.Family;
import com.jivvon.jivvon.entities.Patient;
import lombok.*;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FamilyResponse {
    private String familyName;
    private String inviteCode;
    private List<PatientResponse> patients;
}