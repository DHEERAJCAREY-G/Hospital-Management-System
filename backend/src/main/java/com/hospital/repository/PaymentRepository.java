package com.hospital.repository;

import com.hospital.model.Payment;
import com.hospital.model.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByAppointmentId(Long appointmentId);
    List<Payment> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    List<Payment> findByStatus(PaymentStatus status);
    List<Payment> findAllByOrderByCreatedAtDesc();
}
