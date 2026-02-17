package com.jivvon.jivvon.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GoogleAuthRequest {
    private String credential;
    private String email;
    private String fullName;
    private String picture;
    private String googleId;
}
