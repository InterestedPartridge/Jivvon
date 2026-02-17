package com.jivvon.jivvon.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class JoinFamilyRequest {
    @NotBlank private String inviteCode;
    @NotBlank @Email private String email;
}