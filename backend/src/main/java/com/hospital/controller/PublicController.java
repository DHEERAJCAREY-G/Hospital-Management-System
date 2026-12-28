package com.hospital.controller;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.service.AppointmentService;
import com.hospital.service.DoctorService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final DoctorService doctorService;
    private final AppointmentService appointmentService;

    public PublicController(DoctorService doctorService, AppointmentService appointmentService) {
        this.doctorService = doctorService;
        this.appointmentService = appointmentService;
    }

    @GetMapping("/departments")
    public ResponseEntity<List<DepartmentDto>> getDepartments() {
        return ResponseEntity.ok(doctorService.getAllDepartments());
    }

    @GetMapping("/treatments")
    public ResponseEntity<List<TreatmentDto>> getTreatments(@RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(doctorService.getTreatments(departmentId));
    }

    @GetMapping("/doctors")
    public ResponseEntity<List<DoctorDto>> getDoctors(@RequestParam(required = false) Long departmentId) {
        return ResponseEntity.ok(doctorService.getDoctors(departmentId, false));
    }

    @GetMapping("/doctors/{doctorId}")
    public ResponseEntity<DoctorDto> getDoctor(@PathVariable Long doctorId) {
        return ResponseEntity.ok(doctorService.getDoctorById(doctorId));
    }

    @GetMapping("/doctors/{doctorId}/availability")
    public ResponseEntity<AvailabilityDto> getAvailability(
            @PathVariable Long doctorId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(appointmentService.getAvailableSlots(doctorId, date));
    }
}
