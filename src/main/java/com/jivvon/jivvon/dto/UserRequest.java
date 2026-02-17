package com.jivvon.jivvon.dto;

import lombok.Data;

@Data
public class UserRequest {
    private String email;
    private String password;
    private String fullName;
}
