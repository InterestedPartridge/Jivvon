package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.AuthRequest;
import com.jivvon.jivvon.dto.AuthResponse;
import com.jivvon.jivvon.dto.GoogleAuthRequest;
import com.jivvon.jivvon.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody AuthRequest dto) {
        return authService.register(dto);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody AuthRequest dto) {
        return authService.login(dto);
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> googleAuth(@RequestBody GoogleAuthRequest dto) {
        try {
            AuthResponse response = authService.googleAuth(dto);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
}
