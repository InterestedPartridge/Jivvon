package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.Family;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FamilyRepository extends JpaRepository<Family, Long> {
    Optional<Family> findByInviteCode(String code);
}