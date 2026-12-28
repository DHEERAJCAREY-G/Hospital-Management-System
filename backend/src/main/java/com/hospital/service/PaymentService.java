package com.hospital.service;

import com.hospital.dto.HospitalDtos.PaymentDto;
import com.hospital.exception.ApiException;
import com.hospital.model.Payment;
import com.hospital.model.PaymentStatus;
import com.hospital.model.User;
import com.hospital.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final DtoMapper mapper;

    public PaymentService(PaymentRepository paymentRepository, DtoMapper mapper) {
        this.paymentRepository = paymentRepository;
        this.mapper = mapper;
    }

    public List<PaymentDto> getPatientPayments(Long patientId) {
        return paymentRepository.findByPatientIdOrderByCreatedAtDesc(patientId)
                .stream().map(mapper::toPaymentDto).toList();
    }

    public List<PaymentDto> getAllPayments() {
        return paymentRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(mapper::toPaymentDto).toList();
    }

    @Transactional
    public PaymentDto processPayment(Long paymentId, User patient, String paymentMethod) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> ApiException.notFound("Payment invoice not found"));

        if (!payment.getPatient().getId().equals(patient.getId())) {
            throw ApiException.forbidden("You can only pay your own invoices");
        }
        if (payment.getStatus() == PaymentStatus.PAID) {
            throw ApiException.badRequest("This invoice has already been paid");
        }
        if (payment.getStatus() == PaymentStatus.REFUNDED) {
            throw ApiException.badRequest("This invoice has been refunded for a cancelled appointment");
        }

        payment.setStatus(PaymentStatus.PAID);
        payment.setPaymentMethod(paymentMethod.toUpperCase());
        payment.setTransactionRef("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        payment.setPaidAt(LocalDateTime.now());

        return mapper.toPaymentDto(paymentRepository.save(payment));
    }
}
