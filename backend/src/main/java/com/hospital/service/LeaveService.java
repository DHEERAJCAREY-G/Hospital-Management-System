package com.hospital.service;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.AppointmentRepository;
import com.hospital.repository.DoctorRepository;
import com.hospital.repository.LeaveRequestRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class LeaveService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final int maxConcurrentPerDept;

    public LeaveService(
            LeaveRequestRepository leaveRequestRepository,
            AppointmentRepository appointmentRepository,
            DoctorRepository doctorRepository,
            @Value("${app.leave.max-concurrent-per-department:1}") int maxConcurrentPerDept) {
        this.leaveRequestRepository = leaveRequestRepository;
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.maxConcurrentPerDept = maxConcurrentPerDept;
    }

    public LeaveQuotaDto getDoctorLeaveQuota(Doctor doctor, int year, int month) {
        List<LeaveRequest> approved = leaveRequestRepository.findByDoctorIdAndStatus(doctor.getId(), LeaveStatus.APPROVED);
        int annualUsed = calculateDaysInYear(approved, year);
        int monthlyUsed = calculateDaysInMonth(approved, year, month);
        int pendingCount = leaveRequestRepository.findByDoctorIdAndStatus(doctor.getId(), LeaveStatus.PENDING).size();

        return new LeaveQuotaDto(
                doctor.getId(),
                doctor.getUser().getFullName(),
                doctor.getAnnualLeaveLimit(),
                annualUsed,
                Math.max(0, doctor.getAnnualLeaveLimit() - annualUsed),
                doctor.getMonthlyLeaveLimit(),
                monthlyUsed,
                Math.max(0, doctor.getMonthlyLeaveLimit() - monthlyUsed),
                pendingCount
        );
    }

    @Transactional
    public LeaveRequestDto submitLeaveRequest(Doctor doctor, CreateLeaveRequest req) {
        if (req.endDate().isBefore(req.startDate())) {
            throw ApiException.badRequest("End date cannot be before start date");
        }
        if (req.startDate().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Cannot request leave for past dates");
        }

        int totalDays = (int) ChronoUnit.DAYS.between(req.startDate(), req.endDate()) + 1;

        // Prevent duplicate / overlapping leave requests
        List<LeaveRequest> overlapping = leaveRequestRepository.findOverlappingLeavesForDoctor(
                doctor.getId(), List.of(LeaveStatus.PENDING, LeaveStatus.APPROVED),
                req.startDate(), req.endDate());
        if (!overlapping.isEmpty()) {
            throw ApiException.conflict("You already have a pending or approved leave request overlapping these dates");
        }

        // Enforce annual & monthly limits (Emergency bypasses monthly cap check on request but still flagged)
        List<LeaveRequest> approved = leaveRequestRepository.findByDoctorIdAndStatus(doctor.getId(), LeaveStatus.APPROVED);
        int annualUsed = calculateDaysInYear(approved, req.startDate().getYear());
        if (annualUsed + totalDays > doctor.getAnnualLeaveLimit()) {
            throw ApiException.badRequest(String.format(
                    "Annual leave limit exceeded. Used %d/%d days; requested %d day(s).",
                    annualUsed, doctor.getAnnualLeaveLimit(), totalDays));
        }

        int monthlyUsed = calculateDaysInMonth(approved, req.startDate().getYear(), req.startDate().getMonthValue());
        if (req.leaveType() != LeaveType.EMERGENCY && monthlyUsed + totalDays > doctor.getMonthlyLeaveLimit()) {
            throw ApiException.badRequest(String.format(
                    "Monthly leave limit exceeded for %s. Used %d/%d days; requested %d day(s).",
                    req.startDate().getMonth(), monthlyUsed, doctor.getMonthlyLeaveLimit(), totalDays));
        }

        LeaveRequest lr = new LeaveRequest();
        lr.setDoctor(doctor);
        lr.setStartDate(req.startDate());
        lr.setEndDate(req.endDate());
        lr.setTotalDays(totalDays);
        lr.setLeaveType(req.leaveType());
        lr.setReason(req.reason().trim());
        lr.setStatus(LeaveStatus.PENDING);

        return toDto(leaveRequestRepository.save(lr));
    }

    @Transactional
    public LeaveRequestDto reviewLeaveRequest(Long leaveId, ReviewLeaveRequest req, User admin) {
        LeaveRequest lr = leaveRequestRepository.findById(leaveId)
                .orElseThrow(() -> ApiException.notFound("Leave request not found"));

        if (lr.getStatus() != LeaveStatus.PENDING) {
            throw ApiException.badRequest("Leave request has already been " + lr.getStatus());
        }
        if (req.status() == LeaveStatus.PENDING) {
            throw ApiException.badRequest("Review status must be APPROVED or REJECTED");
        }

        if (req.status() == LeaveStatus.APPROVED) {
            Doctor doctor = lr.getDoctor();
            List<LeaveRequest> approved = leaveRequestRepository.findByDoctorIdAndStatus(doctor.getId(), LeaveStatus.APPROVED);
            int annualUsed = calculateDaysInYear(approved, lr.getStartDate().getYear());
            if (annualUsed + lr.getTotalDays() > doctor.getAnnualLeaveLimit()) {
                throw ApiException.badRequest(String.format(
                        "Cannot approve: annual leave limit (%d days) would be exceeded.", doctor.getAnnualLeaveLimit()));
            }

            // Enforce concurrent department leave limit when dept has more than 1 doctor
            long deptDoctorCount = doctorRepository.countByDepartmentId(doctor.getDepartment().getId());
            List<LeaveRequest> concurrentDept = leaveRequestRepository.findOverlappingDepartmentLeaves(
                    doctor.getDepartment().getId(), doctor.getId(), lr.getStartDate(), lr.getEndDate());
            if (deptDoctorCount > 1 && concurrentDept.size() >= maxConcurrentPerDept) {
                throw ApiException.conflict(String.format(
                        "Cannot approve: department coverage limit reached (%d other doctor(s) in %s already on leave during these dates).",
                        concurrentDept.size(), doctor.getDepartment().getName()));
            }

            // Flag any overlapping booked/rescheduled appointments so admin can reschedule them
            List<Appointment> impacted = appointmentRepository.findByDoctorIdAndAppointmentDateBetweenAndStatusIn(
                    doctor.getId(), lr.getStartDate(), lr.getEndDate(),
                    List.of(AppointmentStatus.BOOKED, AppointmentStatus.RESCHEDULED));
            for (Appointment appt : impacted) {
                appt.setStatus(AppointmentStatus.NEEDS_RESCHEDULE);
                appt.setNotes("Flagged automatically due to approved doctor leave (" + lr.getStartDate() + " to " + lr.getEndDate() + ")");
                appointmentRepository.save(appt);
            }
        }

        lr.setStatus(req.status());
        lr.setAdminComment(req.adminComment());
        lr.setReviewedBy(admin);
        lr.setReviewedAt(LocalDateTime.now());
        return toDto(leaveRequestRepository.save(lr));
    }

    public List<LeaveRequestDto> getDoctorLeaves(Long doctorId) {
        return leaveRequestRepository.findByDoctorIdOrderByCreatedAtDesc(doctorId)
                .stream().map(this::toDto).toList();
    }

    public List<LeaveRequestDto> getAllLeaves() {
        return leaveRequestRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toDto).toList();
    }

    public LeaveRequestDto toDto(LeaveRequest lr) {
        Doctor doctor = lr.getDoctor();
        long impacted = appointmentRepository.findByDoctorIdAndAppointmentDateBetweenAndStatusIn(
                doctor.getId(), lr.getStartDate(), lr.getEndDate(),
                List.of(AppointmentStatus.BOOKED, AppointmentStatus.RESCHEDULED, AppointmentStatus.NEEDS_RESCHEDULE)).size();

        List<LeaveRequest> approved = leaveRequestRepository.findByDoctorIdAndStatus(doctor.getId(), LeaveStatus.APPROVED);
        int annualUsed = calculateDaysInYear(approved, lr.getStartDate().getYear());
        int monthlyUsed = calculateDaysInMonth(approved, lr.getStartDate().getYear(), lr.getStartDate().getMonthValue());
        int concurrent = leaveRequestRepository.findOverlappingDepartmentLeaves(
                doctor.getDepartment().getId(), doctor.getId(), lr.getStartDate(), lr.getEndDate()).size();

        return new LeaveRequestDto(
                lr.getId(),
                doctor.getId(),
                doctor.getUser().getFullName(),
                doctor.getDepartment().getName(),
                lr.getStartDate(),
                lr.getEndDate(),
                lr.getTotalDays(),
                lr.getLeaveType(),
                lr.getReason(),
                lr.getStatus(),
                lr.getAdminComment(),
                lr.getReviewedBy() != null ? lr.getReviewedBy().getFullName() : null,
                lr.getReviewedAt(),
                lr.getCreatedAt(),
                impacted,
                annualUsed,
                doctor.getAnnualLeaveLimit(),
                monthlyUsed,
                doctor.getMonthlyLeaveLimit(),
                concurrent
        );
    }

    private int calculateDaysInYear(List<LeaveRequest> leaves, int year) {
        return leaves.stream()
                .filter(l -> l.getStartDate().getYear() == year || l.getEndDate().getYear() == year)
                .mapToInt(LeaveRequest::getTotalDays)
                .sum();
    }

    private int calculateDaysInMonth(List<LeaveRequest> leaves, int year, int month) {
        return leaves.stream()
                .filter(l -> (l.getStartDate().getYear() == year && l.getStartDate().getMonthValue() == month)
                          || (l.getEndDate().getYear() == year && l.getEndDate().getMonthValue() == month))
                .mapToInt(LeaveRequest::getTotalDays)
                .sum();
    }
}
