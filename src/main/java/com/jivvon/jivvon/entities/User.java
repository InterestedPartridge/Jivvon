package com.jivvon.jivvon.entities;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = true)
    private String email;

    @Column(unique = true, nullable = true)
    private String phoneNumber;

    @Column(nullable = true)
    private String password;

    @Column(name = "full_name")
    private String fullName;

    @Column(name = "google_id")
    private String googleId;

    @Column(name = "picture_url")
    private String pictureUrl;

    @Column(name = "auth_provider")
    private String authProvider; // LOCAL, GOOGLE, PHONE
}