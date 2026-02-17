package com.jivvon.jivvon.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthResponse {
    private String accessToken;
    private String refreshToken;
    private String email;
    private String phoneNumber;
    private String fullName;
    private Boolean profileCompleted;
}