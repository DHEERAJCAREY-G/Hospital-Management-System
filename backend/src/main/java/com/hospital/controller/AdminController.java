package com.hospital.controller;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.model.User;
import com.hospital.service.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final DoctorService doctorService;
    private final AppointmentService appointmentService;
    private final LeaveService leaveService;
    private final DashboardService dashboardService;
    private final PaymentService paymentService;

    public AdminController(
            DoctorService doctorService,
            AppointmentService appointmentService,
            LeaveService leaveService,
            DashboardService dashboardService,
            PaymentService paymentService) {
        this.doctorService = doctorService;
        this.appointmentService = appointmentService;
        this.leaveService = leaveService;
        this.dashboardService = dashboardService;
        this.paymentService = paymentService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardAnalyticsDto> getDashboard() {
        return ResponseEntity.ok(dashboardService.getAdminAnalytics());
    }

    @GetMapping("/doctors")
    public ResponseEntity<List<DoctorDto>> getAllDoctors() {
        return ResponseEntity.ok(doctorService.getDoctors(null, true));
    }

    @PostMapping("/doctors")
    public ResponseEntity<DoctorDto> createDoctor(@Valid @RequestBody CreateDoctorRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(doctorService.createDoctor(request));
    }

    @PutMapping("/doctors/{id}")
    public ResponseEntity<DoctorDto> updateDoctor(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDoctorRequest request) {
        return ResponseEntity.ok(doctorService.updateDoctor(id, request));
    }

    @PostMapping("/departments")
    public ResponseEntity<DepartmentDto> createDepartment(@Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(doctorService.createDepartment(request));
    }

    @PostMapping("/treatments")
    public ResponseEntity<TreatmentDto> createTreatment(@Valid @RequestBody TreatmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(doctorService.createTreatment(request));
    }

    @DeleteMapping("/treatments/{id}")
    public ResponseEntity<Void> deleteTreatment(@PathVariable Long id) {
        doctorService.deleteTreatment(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/leaves")
    public ResponseEntity<List<LeaveRequestDto>> getAllLeaves() {
        return ResponseEntity.ok(leaveService.getAllLeaves());
    }

    @PostMapping("/leaves/{id}/review")
    public ResponseEntity<LeaveRequestDto> reviewLeave(
            @PathVariable Long id,
            @Valid @RequestBody ReviewLeaveRequest request,
            @AuthenticationPrincipal User admin) {
        return ResponseEntity.ok(leaveService.reviewLeaveRequest(id, request, admin));
    }

    @GetMapping("/appointments")
    public ResponseEntity<List<AppointmentDto>> getAllAppointments() {
        return ResponseEntity.ok(appointmentService.getAllAppointments());
    }

    @PostMapping("/appointments/{id}/reschedule")
    public ResponseEntity<AppointmentDto> rescheduleAppointment(
            @PathVariable Long id,
            @Valid @RequestBody RescheduleRequest request) {
        return ResponseEntity.ok(appointmentService.rescheduleAppointment(id, request));
    }

    @PostMapping("/appointments/{id}/cancel")
    public ResponseEntity<AppointmentDto> cancelAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal User admin) {
        return ResponseEntity.ok(appointmentService.cancelAppointment(id, admin));
    }

    @GetMapping("/payments")
    public ResponseEntity<List<PaymentDto>> getAllPayments() {
        return ResponseEntity.ok(paymentService.getAllPayments());
    }
}
