package com.hospital.dto;

import com.hospital.model.AppointmentStatus;
import com.hospital.model.LeaveStatus;
import com.hospital.model.LeaveType;
import com.hospital.model.PaymentStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public class HospitalDtos {

    // Department & Treatment
    public record DepartmentDto(Long id, String name, String description, String icon, String floor, long doctorCount) {}

    public record DepartmentRequest(
            @NotBlank String name,
            String description,
            String icon,
            String floor
    ) {}

    public record TreatmentDto(
            Long id,
            Long departmentId,
            String departmentName,
            String name,
            String description,
            BigDecimal baseCost,
            int durationMinutes
    ) {}

    public record TreatmentRequest(
            @NotNull Long departmentId,
            @NotBlank String name,
            String description,
            @NotNull @DecimalMin("0.01") BigDecimal baseCost,
            @Min(10) @Max(240) int durationMinutes
    ) {}

    // Doctor & Schedule
    public record DoctorScheduleDto(
            Long id,
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            int slotDurationMinutes,
            boolean working
    ) {}

    public record UpdateScheduleRequest(
            @NotNull List<ScheduleEntry> schedules
    ) {
        public record ScheduleEntry(
                @NotNull DayOfWeek dayOfWeek,
                @NotNull LocalTime startTime,
                @NotNull LocalTime endTime,
                @Min(15) @Max(120) int slotDurationMinutes,
                boolean working
        ) {}
    }

    public record DoctorDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String phone,
            Long departmentId,
            String departmentName,
            String specialization,
            String qualification,
            int experienceYears,
            BigDecimal consultationFee,
            String bio,
            String roomNumber,
            double rating,
            int annualLeaveLimit,
            int monthlyLeaveLimit,
            boolean available,
            List<DoctorScheduleDto> schedules
    ) {}

    public record CreateDoctorRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6) String password,
            String phone,
            @NotNull Long departmentId,
            @NotBlank String specialization,
            String qualification,
            @Min(0) int experienceYears,
            @NotNull @DecimalMin("0.01") BigDecimal consultationFee,
            String bio,
            String roomNumber,
            @Min(1) @Max(60) int annualLeaveLimit,
            @Min(1) @Max(15) int monthlyLeaveLimit
    ) {}

    public record UpdateDoctorRequest(
            String fullName,
            String phone,
            Long departmentId,
            String specialization,
            String qualification,
            Integer experienceYears,
            BigDecimal consultationFee,
            String bio,
            String roomNumber,
            Integer annualLeaveLimit,
            Integer monthlyLeaveLimit,
            Boolean available
    ) {}

    public record TimeSlotDto(
            LocalTime startTime,
            LocalTime endTime,
            boolean available,
            String unavailableReason
    ) {}

    public record AvailabilityDto(
            Long doctorId,
            LocalDate date,
            boolean onLeave,
            boolean workingDay,
            String message,
            List<TimeSlotDto> slots
    ) {}

    // Appointment
    public record BookAppointmentRequest(
            @NotNull Long doctorId,
            Long treatmentId,
            @NotNull LocalDate appointmentDate,
            @NotNull LocalTime startTime,
            String reason
    ) {}

    public record RescheduleRequest(
            @NotNull LocalDate appointmentDate,
            @NotNull LocalTime startTime,
            Long doctorId,
            String notes
    ) {}

    public record AppointmentDto(
            Long id,
            Long patientId,
            String patientName,
            String patientEmail,
            String patientPhone,
            String patientBloodGroup,
            Long doctorId,
            String doctorName,
            String doctorSpecialization,
            Long departmentId,
            String departmentName,
            String roomNumber,
            Long treatmentId,
            String treatmentName,
            LocalDate appointmentDate,
            LocalTime startTime,
            LocalTime endTime,
            AppointmentStatus status,
            String reason,
            String notes,
            BigDecimal fee,
            PaymentStatus paymentStatus,
            Long paymentId,
            boolean hasPrescription,
            Long prescriptionId,
            LocalDateTime createdAt
    ) {}

    // Payment
    public record PaymentDto(
            Long id,
            Long appointmentId,
            Long patientId,
            String patientName,
            String doctorName,
            String departmentName,
            String treatmentName,
            LocalDate appointmentDate,
            LocalTime startTime,
            BigDecimal amount,
            PaymentStatus status,
            String paymentMethod,
            String transactionRef,
            LocalDateTime paidAt,
            LocalDateTime createdAt
    ) {}

    public record ProcessPaymentRequest(
            @NotBlank String paymentMethod
    ) {}

    // Leave
    public record CreateLeaveRequest(
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate,
            @NotNull LeaveType leaveType,
            @NotBlank String reason
    ) {}

    public record ReviewLeaveRequest(
            @NotNull LeaveStatus status,
            String adminComment
    ) {}

    public record LeaveQuotaDto(
            Long doctorId,
            String doctorName,
            int annualLimit,
            int annualUsed,
            int annualRemaining,
            int monthlyLimit,
            int monthlyUsed,
            int monthlyRemaining,
            int pendingRequests
    ) {}

    public record LeaveRequestDto(
            Long id,
            Long doctorId,
            String doctorName,
            String departmentName,
            LocalDate startDate,
            LocalDate endDate,
            int totalDays,
            LeaveType leaveType,
            String reason,
            LeaveStatus status,
            String adminComment,
            String reviewedByName,
            LocalDateTime reviewedAt,
            LocalDateTime createdAt,
            long impactedAppointmentsCount,
            int doctorAnnualUsed,
            int doctorAnnualLimit,
            int doctorMonthlyUsed,
            int doctorMonthlyLimit,
            int concurrentDeptLeaves
    ) {}

    // Prescription
    public record MedicationItem(
            @NotBlank String name,
            @NotBlank String dosage,
            @NotBlank String frequency,
            @NotBlank String duration,
            String instructions
    ) {}

    public record CreatePrescriptionRequest(
            @NotNull Long appointmentId,
            @NotBlank String diagnosis,
            @NotEmpty List<MedicationItem> medications,
            String clinicalNotes,
            LocalDate followUpDate
    ) {}

    public record PrescriptionDto(
            Long id,
            Long appointmentId,
            LocalDate appointmentDate,
            Long doctorId,
            String doctorName,
            String doctorSpecialization,
            String departmentName,
            Long patientId,
            String patientName,
            String patientEmail,
            String patientBloodGroup,
            String diagnosis,
            List<MedicationItem> medications,
            String clinicalNotes,
            LocalDate followUpDate,
            LocalDateTime issuedAt
    ) {}

    // Patient History
    public record PatientHistoryDto(
            Long patientId,
            String fullName,
            String email,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String bloodGroup,
            String address,
            List<AppointmentDto> appointments,
            List<PrescriptionDto> prescriptions
    ) {}

    // Admin Analytics Dashboard
    public record DepartmentStatDto(
            Long departmentId,
            String departmentName,
            long doctorCount,
            long totalAppointments,
            long completedAppointments,
            BigDecimal revenue
    ) {}

    public record DoctorStatDto(
            Long doctorId,
            String doctorName,
            String departmentName,
            long totalAppointments,
            long completedAppointments,
            long upcomingAppointments,
            long leaveDaysUsed,
            BigDecimal revenue
    ) {}

    public record DashboardAnalyticsDto(
            long totalPatients,
            long totalDoctors,
            long totalAppointments,
            long todayAppointments,
            long pendingLeaves,
            long needsRescheduleCount,
            BigDecimal totalRevenue,
            BigDecimal pendingRevenue,
            List<DepartmentStatDto> departmentStats,
            List<DoctorStatDto> doctorStats,
            java.util.Map<String, Long> appointmentsByStatus
    ) {}
}
