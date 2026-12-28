package com.hospital.repository;

import com.hospital.model.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    Optional<Doctor> findByUserId(Long userId);
    Optional<Doctor> findByUserEmailIgnoreCase(String email);
    List<Doctor> findByDepartmentId(Long departmentId);
    List<Doctor> findByAvailableTrue();
    long countByDepartmentId(Long departmentId);
}
