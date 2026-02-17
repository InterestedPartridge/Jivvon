package com.jivvon.jivvon.dto;

import lombok.Data;

@Data
public class PhoneVerifyRequest {
    private String phoneNumber;
    private String otp;
    private String fullName; // Optional for new users
}
