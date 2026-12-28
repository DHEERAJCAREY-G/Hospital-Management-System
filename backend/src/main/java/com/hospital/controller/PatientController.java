package com.hospital.controller;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.model.User;
import com.hospital.service.AppointmentService;
import com.hospital.service.PaymentService;
import com.hospital.service.PrescriptionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patient")
public class PatientController {

    private final AppointmentService appointmentService;
    private final PrescriptionService prescriptionService;
    private final PaymentService paymentService;

    public PatientController(
            AppointmentService appointmentService,
            PrescriptionService prescriptionService,
            PaymentService paymentService) {
        this.appointmentService = appointmentService;
        this.prescriptionService = prescriptionService;
        this.paymentService = paymentService;
    }

    @GetMapping("/appointments")
    public ResponseEntity<List<AppointmentDto>> getMyAppointments(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(appointmentService.getPatientAppointments(user.getId()));
    }

    @PostMapping("/appointments")
    public ResponseEntity<AppointmentDto> bookAppointment(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody BookAppointmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(appointmentService.bookAppointment(user, request));
    }

    @PostMapping("/appointments/{id}/cancel")
    public ResponseEntity<AppointmentDto> cancelAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(appointmentService.cancelAppointment(id, user));
    }

    @GetMapping("/prescriptions")
    public ResponseEntity<List<PrescriptionDto>> getMyPrescriptions(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(prescriptionService.getPatientPrescriptions(user.getId()));
    }

    @GetMapping("/payments")
    public ResponseEntity<List<PaymentDto>> getMyPayments(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(paymentService.getPatientPayments(user.getId()));
    }

    @PostMapping("/payments/{id}/pay")
    public ResponseEntity<PaymentDto> payInvoice(
            @PathVariable Long id,
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ProcessPaymentRequest request) {
        return ResponseEntity.ok(paymentService.processPayment(id, user, request.paymentMethod()));
    }
}
