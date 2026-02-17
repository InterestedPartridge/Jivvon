package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.AuthRequest;
import com.jivvon.jivvon.dto.AuthResponse;
import com.jivvon.jivvon.dto.GoogleAuthRequest;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import com.jivvon.jivvon.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final PatientRepository patientRepository;
    private final JwtUtil jwtUtil;

    /* ---------- registration ---------- */
    public AuthResponse register(AuthRequest dto) {
        if (userRepository.findByEmail(dto.getEmail()).isPresent()) {
            throw new IllegalArgumentException("This email is already registered. Please login or use a different email.");
        }

        User user = User.builder()
                .email(dto.getEmail())
                .password(passwordEncoder.encode(dto.getPassword()))
                .fullName(dto.getFullName())
                .authProvider("LOCAL")
                .build();
        userRepository.save(user);

        Patient p = Patient.builder()
                .fullName(dto.getFullName() != null ? dto.getFullName() : dto.getEmail())
                .accountHolder(user)
                .profileCompleted(false)
                .build();
        patientRepository.save(p);

        UserDetails details = userDetailsService.loadUserByUsername(user.getEmail());
        return AuthResponse.builder()
                .accessToken(jwtUtil.generateAccessToken(details))
                .refreshToken(jwtUtil.generateRefreshToken(details))
                .email(user.getEmail())
                .fullName(user.getFullName())
                .profileCompleted(false)
                .build();
    }

    /* ---------- login ---------- */
    public AuthResponse login(AuthRequest dto) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(dto.getEmail(), dto.getPassword())
        );

        User user = userRepository.findByEmail(dto.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        
        Patient patient = patientRepository.findByAccountHolderId(user.getId()).orElse(null);
        boolean profileCompleted = patient != null && Boolean.TRUE.equals(patient.getProfileCompleted());

        UserDetails details = userDetailsService.loadUserByUsername(dto.getEmail());
        return AuthResponse.builder()
                .accessToken(jwtUtil.generateAccessToken(details))
                .refreshToken(jwtUtil.generateRefreshToken(details))
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phoneNumber(user.getPhoneNumber())
                .profileCompleted(profileCompleted)
                .build();
    }

    /* ---------- Google OAuth login ---------- */
    public AuthResponse googleAuth(GoogleAuthRequest dto) {
        // Check if user already exists
        Optional<User> existingUser = userRepository.findByEmail(dto.getEmail());

        User user;
        if (existingUser.isPresent()) {
            // Update existing user with Google info if they haven't linked before
            user = existingUser.get();
            if (user.getGoogleId() == null) {
                user.setGoogleId(dto.getGoogleId());
                user.setPictureUrl(dto.getPicture());
                if (user.getFullName() == null) {
                    user.setFullName(dto.getFullName());
                }
                userRepository.save(user);
            }
        } else {
            // Create new user with Google credentials
            // Generate a random password since Google users won't use password login
            String randomPassword = UUID.randomUUID().toString();

            user = User.builder()
                    .email(dto.getEmail())
                    .password(passwordEncoder.encode(randomPassword))
                    .fullName(dto.getFullName())
                    .googleId(dto.getGoogleId())
                    .pictureUrl(dto.getPicture())
                    .authProvider("GOOGLE")
                    .build();
            userRepository.save(user);

            // Create patient record for new user
            Patient p = Patient.builder()
                    .fullName(dto.getFullName())
                    .accountHolder(user)
                    .build();
            patientRepository.save(p);
        }

        UserDetails details = userDetailsService.loadUserByUsername(user.getEmail());
        return AuthResponse.builder()
                .accessToken(jwtUtil.generateAccessToken(details))
                .refreshToken(jwtUtil.generateRefreshToken(details))
                .build();
    }
}