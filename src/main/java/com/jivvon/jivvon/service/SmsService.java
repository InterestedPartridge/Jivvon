package com.jivvon.jivvon.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class SmsService {

    @Value("${sms.provider:CONSOLE}")
    private String smsProvider;

    // For production, add Twilio credentials
    // @Value("${twilio.account-sid:}")
    // private String twilioAccountSid;
    
    // @Value("${twilio.auth-token:}")
    // private String twilioAuthToken;
    
    // @Value("${twilio.phone-number:}")
    // private String twilioPhoneNumber;

    public void sendOtp(String phoneNumber, String otp) {
        if ("CONSOLE".equals(smsProvider)) {
            // Development mode - log OTP to console
            log.info("📱 SMS OTP for {}: {}", phoneNumber, otp);
            log.info("==========================================");
            log.info("  OTP CODE: {} ", otp);
            log.info("  Phone: {}", phoneNumber);
            log.info("  Valid for 5 minutes");
            log.info("==========================================");
        } else if ("TWILIO".equals(smsProvider)) {
            // Production mode - send via Twilio
            sendViaTwilio(phoneNumber, otp);
        }
    }

    private void sendViaTwilio(String phoneNumber, String otp) {
        try {
            // TODO: Implement Twilio integration
            // Twilio.init(twilioAccountSid, twilioAuthToken);
            // Message message = Message.creator(
            //     new PhoneNumber(phoneNumber),
            //     new PhoneNumber(twilioPhoneNumber),
            //     "Your JIVVON verification code is: " + otp
            // ).create();
            // log.info("SMS sent successfully via Twilio: {}", message.getSid());
            
            log.warn("Twilio integration not configured. OTP: {}", otp);
        } catch (Exception e) {
            log.error("Failed to send SMS via Twilio", e);
            throw new RuntimeException("Failed to send OTP SMS");
        }
    }
}
