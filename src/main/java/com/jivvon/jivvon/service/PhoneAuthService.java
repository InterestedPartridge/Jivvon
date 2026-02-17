package com.jivvon.jivvon.service;

import com.jivvon.jivvon.entities.OtpVerification;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.OtpVerificationRepository;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class PhoneAuthService {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final OtpVerificationRepository otpRepository;
    private final SmsService smsService;

    @Value("${otp.expiry-minutes:5}")
    private int otpExpiryMinutes;

    @Value("${otp.length:6}")
    private int otpLength;

    private final SecureRandom random = new SecureRandom();

    @Transactional
    public void sendOtp(String phoneNumber) {
        // Validate phone number format
        if (!isValidPhoneNumber(phoneNumber)) {
            throw new IllegalArgumentException("Invalid phone number format");
        }

        // Delete old OTPs for this phone number
        otpRepository.deleteByPhoneNumber(phoneNumber);

        // Generate new OTP
        String otp = generateOtp();
        LocalDateTime expiryTime = LocalDateTime.now().plusMinutes(otpExpiryMinutes);

        // Save OTP
        OtpVerification otpVerification = OtpVerification.builder()
                .phoneNumber(phoneNumber)
                .otp(otp)
                .expiryTime(expiryTime)
                .verified(false)
                .attemptCount(0)
                .build();
        otpRepository.save(otpVerification);

        // Send OTP via SMS
        smsService.sendOtp(phoneNumber, otp);

        log.info("OTP sent to phone number: {}", phoneNumber);
    }

    @Transactional
    public User verifyOtpAndLogin(String phoneNumber, String otp, String fullName) {
        // Find the latest unverified OTP for this phone number
        OtpVerification otpVerification = otpRepository
                .findByPhoneNumberAndVerifiedFalseOrderByCreatedAtDesc(phoneNumber)
                .orElseThrow(() -> new IllegalArgumentException("No OTP found for this phone number"));

        // Check if OTP is expired
        if (otpVerification.isExpired()) {
            throw new IllegalArgumentException("OTP has expired. Please request a new one.");
        }

        // Check attempt count
        if (!otpVerification.canAttempt()) {
            throw new IllegalArgumentException("Maximum OTP attempts exceeded. Please request a new OTP.");
        }

        // Increment attempt count
        otpVerification.setAttemptCount(otpVerification.getAttemptCount() + 1);
        otpRepository.save(otpVerification);

        // Verify OTP
        if (!otpVerification.getOtp().equals(otp)) {
            throw new IllegalArgumentException("Invalid OTP. Attempts remaining: " + 
                (3 - otpVerification.getAttemptCount()));
        }

        // Mark OTP as verified
        otpVerification.setVerified(true);
        otpRepository.save(otpVerification);

        // Find or create user
        User user = userRepository.findByPhoneNumber(phoneNumber)
                .orElseGet(() -> createPhoneUser(phoneNumber, fullName));

        log.info("User logged in via phone: {}", phoneNumber);
        return user;
    }

    private User createPhoneUser(String phoneNumber, String fullName) {
        User user = User.builder()
                .phoneNumber(phoneNumber)
                .fullName(fullName != null ? fullName : "User")
                .authProvider("PHONE")
                .build();
        user = userRepository.save(user);

        // Create default patient profile
        Patient patient = new Patient();
        patient.setAccountHolder(user);
        patient.setFullName(user.getFullName());
        patient.setPhone(phoneNumber);
        patient.setGender("Not specified");
        patientRepository.save(patient);

        log.info("New phone user created: {}", phoneNumber);
        return user;
    }

    private String generateOtp() {
        StringBuilder otp = new StringBuilder();
        for (int i = 0; i < otpLength; i++) {
            otp.append(random.nextInt(10));
        }
        return otp.toString();
    }

    private boolean isValidPhoneNumber(String phoneNumber) {
        // Basic validation - should start with + and contain only digits
        return phoneNumber != null && 
               phoneNumber.matches("^\\+[1-9]\\d{1,14}$");
    }
}
