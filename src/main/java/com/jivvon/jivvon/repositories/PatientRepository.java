package com.jivvon.jivvon.repositories;

import com.jivvon.jivvon.entities.Family;
import com.jivvon.jivvon.entities.Patient;
import com.jivvon.jivvon.entities.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    List<Patient> findByFamily(Family family);
    Optional<Patient> findByAccountHolder(User user);
    Optional<Patient> findByAccountHolderId(Long accountHolderId);
}