package com.jivvon.jivvon.entities;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Prescription {
    @Id @GeneratedValue
    private Long id;

    @Column(nullable = false)
    private String fileName;          // original name

    private String prescriptionName;  // user-given display name

    @Column(nullable = false)
    private String fileUrl;           // relative URL

    @Column(nullable = false)
    private String clinicName;

    @Column(nullable = false)
    private LocalDateTime visitDate;

    @Column(nullable = false)
    private String doctorName;

    private Long fileSize;

    private String mimeType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;
}