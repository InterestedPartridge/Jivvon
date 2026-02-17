package com.jivvon.jivvon.controller;

import com.jivvon.jivvon.dto.UserResponse;
import com.jivvon.jivvon.dto.UserRequest;
import com.jivvon.jivvon.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.jivvon.jivvon.service.UserService;
import com.jivvon.jivvon.dto.AuthRequest;
import com.jivvon.jivvon.dto.AuthResponse;

@RequestMapping("/api/v1/users")
@RestController
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final AuthService authService;
//
//    @PostMapping
//    @ResponseStatus(HttpStatus.CREATED)
//    public UserResponse create(@RequestBody UserRequest req) {
//        return userService.createUser(req);
//    }
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody AuthRequest dto) {
        return authService.register(dto);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody AuthRequest dto) {
        return authService.login(dto);
    }


}
