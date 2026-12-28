package com.hospital;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.AppointmentRepository;
import com.hospital.repository.DoctorRepository;
import com.hospital.repository.LeaveRequestRepository;
import com.hospital.service.LeaveService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LeaveServiceTest {

    @Mock private LeaveRequestRepository leaveRequestRepository;
    @Mock private AppointmentRepository appointmentRepository;
    @Mock private DoctorRepository doctorRepository;

    private LeaveService leaveService;
    private Doctor doctor;
    private User admin;
    private Department cardio;

    @BeforeEach
    void setUp() {
        leaveService = new LeaveService(leaveRequestRepository, appointmentRepository, doctorRepository, 1);

        cardio = new Department();
        cardio.setId(1L);
        cardio.setName("Cardiology");

        User docUser = new User();
        docUser.setId(2L);
        docUser.setFullName("Dr. Arjun Sharma");
        docUser.setRole(Role.DOCTOR);

        doctor = new Doctor();
        doctor.setId(1L);
        doctor.setUser(docUser);
        doctor.setDepartment(cardio);
        doctor.setAnnualLeaveLimit(15);
        doctor.setMonthlyLeaveLimit(3);

        admin = new User();
        admin.setId(1L);
        admin.setFullName("Dr. Sarah Jenkins");
        admin.setRole(Role.ADMIN);
    }

    @Test
    void submitLeaveRequest_rejectsWhenMonthlyLimitExceeded() {
        LocalDate start = LocalDate.now().plusDays(10);
        LeaveRequest existingApproved = new LeaveRequest();
        existingApproved.setStartDate(start.withDayOfMonth(1));
        existingApproved.setEndDate(start.withDayOfMonth(2));
        existingApproved.setTotalDays(2);
        existingApproved.setStatus(LeaveStatus.APPROVED);

        when(leaveRequestRepository.findOverlappingLeavesForDoctor(any(), any(), any(), any()))
                .thenReturn(List.of());
        when(leaveRequestRepository.findByDoctorIdAndStatus(1L, LeaveStatus.APPROVED))
                .thenReturn(List.of(existingApproved));

        CreateLeaveRequest req = new CreateLeaveRequest(start, start.plusDays(1), LeaveType.CASUAL, "Vacation");
        ApiException ex = assertThrows(ApiException.class, () -> leaveService.submitLeaveRequest(doctor, req));
        assertTrue(ex.getMessage().toLowerCase().contains("monthly leave limit exceeded"));
    }

    @Test
    void reviewLeaveRequest_approveFlagsImpactedAppointments() {
        LocalDate start = LocalDate.now().plusDays(5);
        LeaveRequest pending = new LeaveRequest();
        pending.setId(11L);
        pending.setDoctor(doctor);
        pending.setStartDate(start);
        pending.setEndDate(start.plusDays(1));
        pending.setTotalDays(2);
        pending.setLeaveType(LeaveType.CASUAL);
        pending.setReason("Family travel");
        pending.setStatus(LeaveStatus.PENDING);

        Appointment impactedAppt = new Appointment();
        impactedAppt.setId(55L);
        impactedAppt.setDoctor(doctor);
        impactedAppt.setAppointmentDate(start);
        impactedAppt.setStatus(AppointmentStatus.BOOKED);

        when(leaveRequestRepository.findById(11L)).thenReturn(Optional.of(pending));
        when(leaveRequestRepository.findByDoctorIdAndStatus(1L, LeaveStatus.APPROVED)).thenReturn(List.of());
        when(doctorRepository.countByDepartmentId(1L)).thenReturn(2L);
        when(leaveRequestRepository.findOverlappingDepartmentLeaves(1L, 1L, start, start.plusDays(1)))
                .thenReturn(List.of());
        when(appointmentRepository.findByDoctorIdAndAppointmentDateBetweenAndStatusIn(any(), any(), any(), any()))
                .thenReturn(List.of(impactedAppt));
        when(leaveRequestRepository.save(any(LeaveRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        LeaveRequestDto dto = leaveService.reviewLeaveRequest(
                11L, new ReviewLeaveRequest(LeaveStatus.APPROVED, "Approved with coverage"), admin);

        assertEquals(LeaveStatus.APPROVED, dto.status());
        assertEquals(AppointmentStatus.NEEDS_RESCHEDULE, impactedAppt.getStatus());
        verify(appointmentRepository).save(impactedAppt);
    }

    @Test
    void reviewLeaveRequest_blocksConcurrentDepartmentLeaveLimit() {
        LocalDate start = LocalDate.now().plusDays(5);
        LeaveRequest pending = new LeaveRequest();
        pending.setId(12L);
        pending.setDoctor(doctor);
        pending.setStartDate(start);
        pending.setEndDate(start);
        pending.setTotalDays(1);
        pending.setLeaveType(LeaveType.ANNUAL);
        pending.setReason("Conference");
        pending.setStatus(LeaveStatus.PENDING);

        when(leaveRequestRepository.findById(12L)).thenReturn(Optional.of(pending));
        when(leaveRequestRepository.findByDoctorIdAndStatus(1L, LeaveStatus.APPROVED)).thenReturn(List.of());
        when(doctorRepository.countByDepartmentId(1L)).thenReturn(2L);
        when(leaveRequestRepository.findOverlappingDepartmentLeaves(1L, 1L, start, start))
                .thenReturn(List.of(new LeaveRequest()));

        ApiException ex = assertThrows(ApiException.class, () ->
                leaveService.reviewLeaveRequest(12L, new ReviewLeaveRequest(LeaveStatus.APPROVED, null), admin));
        assertTrue(ex.getMessage().toLowerCase().contains("department coverage limit"));
    }
}
