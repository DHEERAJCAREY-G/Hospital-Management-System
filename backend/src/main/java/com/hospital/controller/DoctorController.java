package com.hospital.controller;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.model.Doctor;
import com.hospital.model.User;
import com.hospital.service.AppointmentService;
import com.hospital.service.DoctorService;
import com.hospital.service.LeaveService;
import com.hospital.service.PrescriptionService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/doctor")
public class DoctorController {

    private final DoctorService doctorService;
    private final AppointmentService appointmentService;
    private final LeaveService leaveService;
    private final PrescriptionService prescriptionService;

    public DoctorController(
            DoctorService doctorService,
            AppointmentService appointmentService,
            LeaveService leaveService,
            PrescriptionService prescriptionService) {
        this.doctorService = doctorService;
        this.appointmentService = appointmentService;
        this.leaveService = leaveService;
        this.prescriptionService = prescriptionService;
    }

    @GetMapping("/profile")
    public ResponseEntity<DoctorDto> getProfile(@AuthenticationPrincipal User user) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(doctorService.getDoctorById(doctor.getId()));
    }

    @GetMapping("/schedule")
    public ResponseEntity<List<DoctorScheduleDto>> getSchedule(@AuthenticationPrincipal User user) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(doctorService.getDoctorSchedules(doctor.getId()));
    }

    @PutMapping("/schedule")
    public ResponseEntity<List<DoctorScheduleDto>> updateSchedule(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody UpdateScheduleRequest request) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(doctorService.updateDoctorSchedules(doctor.getId(), request));
    }

    @GetMapping("/appointments")
    public ResponseEntity<List<AppointmentDto>> getAppointments(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(appointmentService.getDoctorAppointments(doctor.getId(), date));
    }

    @PostMapping("/appointments/{id}/complete")
    public ResponseEntity<AppointmentDto> completeAppointment(
            @PathVariable Long id,
            @AuthenticationPrincipal User user) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(appointmentService.markCompleted(id, doctor));
    }

    @GetMapping("/patients")
    public ResponseEntity<List<PatientHistoryDto>> getMyPatients(@AuthenticationPrincipal User user) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(prescriptionService.getPatientsForDoctor(doctor));
    }

    @GetMapping("/patients/{patientId}/history")
    public ResponseEntity<PatientHistoryDto> getPatientHistory(@PathVariable Long patientId) {
        return ResponseEntity.ok(prescriptionService.getPatientHistory(patientId));
    }

    @GetMapping("/prescriptions")
    public ResponseEntity<List<PrescriptionDto>> getMyPrescriptions(@AuthenticationPrincipal User user) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(prescriptionService.getDoctorPrescriptions(doctor.getId()));
    }

    @PostMapping("/prescriptions")
    public ResponseEntity<PrescriptionDto> writePrescription(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody CreatePrescriptionRequest request) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(prescriptionService.writePrescription(doctor, request));
    }

    @GetMapping("/leaves")
    public ResponseEntity<List<LeaveRequestDto>> getMyLeaves(@AuthenticationPrincipal User user) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.ok(leaveService.getDoctorLeaves(doctor.getId()));
    }

    @GetMapping("/leaves/quota")
    public ResponseEntity<LeaveQuotaDto> getMyLeaveQuota(@AuthenticationPrincipal User user) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        LocalDate now = LocalDate.now();
        return ResponseEntity.ok(leaveService.getDoctorLeaveQuota(doctor, now.getYear(), now.getMonthValue()));
    }

    @PostMapping("/leaves")
    public ResponseEntity<LeaveRequestDto> requestLeave(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody CreateLeaveRequest request) {
        Doctor doctor = doctorService.getDoctorEntityByUser(user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(leaveService.submitLeaveRequest(doctor, request));
    }
}
