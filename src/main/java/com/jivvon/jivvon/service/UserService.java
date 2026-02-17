package com.jivvon.jivvon.service;

import com.jivvon.jivvon.dto.UserRequest;
import com.jivvon.jivvon.dto.UserResponse;
import com.jivvon.jivvon.entities.User;
import com.jivvon.jivvon.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder; // <-- import
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

//    public UserResponse createUser(UserRequest req) {
//        if (userRepository.findByEmail(req.getEmail()).isPresent()) {
//            throw new IllegalArgumentException("Email already exists");
//        }
//
//        User user = User.builder()
//                .email(req.getEmail())
//                .password(passwordEncoder.encode(req.getPassword()))
//                .fullName(req.getFullName())
//                .build();
//
//        User saved = userRepository.save(user);
//        return new UserResponse(saved.getId(), saved.getEmail(), saved.getFullName());
//    }
}