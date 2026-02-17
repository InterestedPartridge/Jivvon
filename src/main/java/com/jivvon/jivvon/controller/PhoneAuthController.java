package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.AuthResponse;
import com.jivvon.jivvon.dto.PhoneLoginRequest;
import com.jivvon.jivvon.dto.PhoneVerifyRequest;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.security.JwtUtil;
import com.jivvon.jivvon.service.PhoneAuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/auth/phone")
@RequiredArgsConstructor
public class PhoneAuthController {

    private final PhoneAuthService phoneAuthService;
    private final JwtUtil jwtUtil;
    private final PatientRepository patientRepository;

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody PhoneLoginRequest request) {
        try {
            phoneAuthService.sendOtp(request.getPhoneNumber());
            Map<String, String> response = new HashMap<>();
            response.put("message", "OTP sent successfully");
            response.put("phoneNumber", request.getPhoneNumber());
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody PhoneVerifyRequest request) {
        try {
            User user = phoneAuthService.verifyOtpAndLogin(
                request.getPhoneNumber(), 
                request.getOtp(), 
                request.getFullName()
            );

            // Generate JWT token
            UserDetails userDetails = new org.springframework.security.core.userdetails.User(
                user.getPhoneNumber(), 
                "", 
                new ArrayList<>()
            );
            String token = jwtUtil.generateAccessToken(userDetails);

            // Check if profile is complete
            Patient patient = patientRepository.findByAccountHolderId(user.getId()).orElse(null);
            boolean profileCompleted = patient != null && Boolean.TRUE.equals(patient.getProfileCompleted());

            AuthResponse response = new AuthResponse();
            response.setAccessToken(token);
            response.setEmail(user.getEmail());
            response.setFullName(user.getFullName());
            response.setPhoneNumber(user.getPhoneNumber());
            response.setProfileCompleted(profileCompleted);

            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }
}
