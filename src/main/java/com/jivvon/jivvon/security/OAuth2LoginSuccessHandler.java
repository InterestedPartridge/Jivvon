package com.jivvon.jivvon.security;

import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.PatientRepository;
import com.jivvon.jivvon.repositories.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final JwtUtil jwtUtil;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {
        OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
        OAuth2User oAuth2User = oauthToken.getPrincipal();
        String registrationId = oauthToken.getAuthorizedClientRegistrationId();
        
        // Extract user information based on provider
        String email = extractEmail(oAuth2User, registrationId);
        String name = extractName(oAuth2User, registrationId);
        String providerId = extractProviderId(oAuth2User, registrationId);
        
        if (email == null || email.isEmpty()) {
            // Redirect to error page if email is not provided
            getRedirectStrategy().sendRedirect(request, response, 
                "http://localhost:5173/welcome?error=email_required");
            return;
        }
        
        // Find or create user
        User user = userRepository.findByEmail(email)
            .orElseGet(() -> createNewOAuth2User(email, name, registrationId, providerId));
        
        // Check if profile is complete
        Patient patient = patientRepository.findByAccountHolderId(user.getId()).orElse(null);
        boolean profileCompleted = patient != null && Boolean.TRUE.equals(patient.getProfileCompleted());
        
        // Generate JWT token using email as subject
        String jwtToken = jwtUtil.generateAccessToken(
            new org.springframework.security.core.userdetails.User(
                user.getEmail(), 
                "", 
                new java.util.ArrayList<>()
            )
        );
        
        // Redirect to frontend with token and profile status
        String redirectUrl = UriComponentsBuilder.fromUriString("http://localhost:5173/oauth2/redirect")
            .queryParam("token", jwtToken)
            .queryParam("email", user.getEmail())
            .queryParam("name", user.getFullName())
            .queryParam("profileCompleted", profileCompleted)
            .build()
            .encode()
            .toUriString();
        
        getRedirectStrategy().sendRedirect(request, response, redirectUrl);
    }
    
    private String extractEmail(OAuth2User oAuth2User, String registrationId) {
        Map<String, Object> attributes = oAuth2User.getAttributes();
        
        if ("google".equals(registrationId)) {
            return (String) attributes.get("email");
        } else if ("apple".equals(registrationId)) {
            return (String) attributes.get("email");
        }
        
        return (String) attributes.get("email");
    }
    
    private String extractName(OAuth2User oAuth2User, String registrationId) {
        Map<String, Object> attributes = oAuth2User.getAttributes();
        
        if ("google".equals(registrationId)) {
            return (String) attributes.get("name");
        } else if ("apple".equals(registrationId)) {
            String firstName = (String) attributes.get("firstName");
            String lastName = (String) attributes.get("lastName");
            if (firstName != null && lastName != null) {
                return firstName + " " + lastName;
            }
            return firstName != null ? firstName : "User";
        }
        
        return (String) attributes.getOrDefault("name", "User");
    }
    
    private String extractProviderId(OAuth2User oAuth2User, String registrationId) {
        Map<String, Object> attributes = oAuth2User.getAttributes();
        
        if ("google".equals(registrationId)) {
            return (String) attributes.get("sub");
        } else if ("apple".equals(registrationId)) {
            return (String) attributes.get("sub");
        }
        
        return oAuth2User.getName();
    }
    
    private User createNewOAuth2User(String email, String name, String provider, String providerId) {
        User user = new User();
        user.setEmail(email);
        user.setFullName(name != null ? name : email.split("@")[0]);
        user.setPassword(""); // OAuth2 users don't have passwords
        user.setAuthProvider(provider.toUpperCase());
        if ("google".equals(provider)) {
            user.setGoogleId(providerId);
        }
        user = userRepository.save(user);
        
        // Create default patient profile
        Patient patient = new Patient();
        patient.setAccountHolder(user);
        patient.setFullName(user.getFullName());
        patient.setGender("Not specified");
        patientRepository.save(patient);
        
        return user;
    }
}
