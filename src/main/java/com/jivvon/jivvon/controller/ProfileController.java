package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.ProfileCompletionRequest;
import com.jivvon.jivvon.dto.ProfileCompletionResponse;
import com.jivvon.jivvon.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @PostMapping("/complete")
    public ResponseEntity<?> completeProfile(@RequestBody ProfileCompletionRequest request) {
        try {
            // Get authenticated user's email/phone from JWT
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String identifier = auth.getName(); // This will be email or phone number

            // Try to determine if it's email or phone
            String email = null;
            String phoneNumber = null;
            
            if (identifier.contains("@")) {
                email = identifier;
            } else if (identifier.startsWith("+")) {
                phoneNumber = identifier;
            } else {
                // Fallback - try both
                email = identifier;
            }

            ProfileCompletionResponse response = profileService.completeProfile(email, phoneNumber, request);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getProfile() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String identifier = auth.getName();

            String email = null;
            String phoneNumber = null;
            
            if (identifier.contains("@")) {
                email = identifier;
            } else if (identifier.startsWith("+")) {
                phoneNumber = identifier;
            } else {
                email = identifier;
            }

            ProfileCompletionResponse response = profileService.getProfile(email, phoneNumber);
            if (response == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping("/status")
    public ResponseEntity<?> checkProfileStatus() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String identifier = auth.getName();

            String email = null;
            String phoneNumber = null;
            
            if (identifier.contains("@")) {
                email = identifier;
            } else if (identifier.startsWith("+")) {
                phoneNumber = identifier;
            } else {
                email = identifier;
            }

            boolean isComplete = profileService.isProfileComplete(email, phoneNumber);
            return ResponseEntity.ok(new ProfileStatusResponse(isComplete));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    // Inner classes for responses
    private record ErrorResponse(String message) {}
    private record ProfileStatusResponse(boolean profileCompleted) {}
}
