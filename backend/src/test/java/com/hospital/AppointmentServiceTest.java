package com.hospital;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hospital.dto.HospitalDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.*;
import com.hospital.service.AppointmentService;
import com.hospital.service.DtoMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock private AppointmentRepository appointmentRepository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private TreatmentRepository treatmentRepository;
    @Mock private DoctorScheduleRepository scheduleRepository;
    @Mock private LeaveRequestRepository leaveRequestRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private PrescriptionRepository prescriptionRepository;

    private AppointmentService appointmentService;
    private Doctor doctor;
    private User patient;
    private LocalDate nextMonday;

    @BeforeEach
    void setUp() {
        DtoMapper mapper = new DtoMapper(new ObjectMapper());
        appointmentService = new AppointmentService(
                appointmentRepository, doctorRepository, treatmentRepository,
                scheduleRepository, leaveRequestRepository, paymentRepository,
                prescriptionRepository, mapper
        );

        Department dept = new Department();
        dept.setId(1L);
        dept.setName("Cardiology");

        User docUser = new User();
        docUser.setId(10L);
        docUser.setFullName("Dr. Arjun Sharma");
        docUser.setEmail("dr.sharma@mednexus.com");
        docUser.setRole(Role.DOCTOR);

        doctor = new Doctor();
        doctor.setId(1L);
        doctor.setUser(docUser);
        doctor.setDepartment(dept);
        doctor.setSpecialization("Cardiology");
        doctor.setConsultationFee(new BigDecimal("150.00"));
        doctor.setAvailable(true);

        patient = new User();
        patient.setId(20L);
        patient.setFullName("Rohan Verma");
        patient.setEmail("patient@mednexus.com");
        patient.setRole(Role.PATIENT);

        nextMonday = LocalDate.now().plusDays(1);
        while (nextMonday.getDayOfWeek() != DayOfWeek.MONDAY) {
            nextMonday = nextMonday.plusDays(1);
        }
    }

    private DoctorSchedule mondaySchedule() {
        DoctorSchedule s = new DoctorSchedule();
        s.setDoctor(doctor);
        s.setDayOfWeek(DayOfWeek.MONDAY);
        s.setStartTime(LocalTime.of(9, 0));
        s.setEndTime(LocalTime.of(12, 0));
        s.setSlotDurationMinutes(30);
        s.setWorking(true);
        return s;
    }

    @Test
    void bookAppointment_createsBookedAppointmentAndPendingPayment() {
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(leaveRequestRepository.findActiveLeavesForDoctorOnDate(1L, LeaveStatus.APPROVED, nextMonday))
                .thenReturn(List.of());
        when(scheduleRepository.findByDoctorIdAndDayOfWeek(1L, DayOfWeek.MONDAY))
                .thenReturn(Optional.of(mondaySchedule()));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNot(1L, nextMonday, AppointmentStatus.CANCELLED))
                .thenReturn(List.of());
        when(appointmentRepository.findByPatientIdAndAppointmentDateAndStatusNot(20L, nextMonday, AppointmentStatus.CANCELLED))
                .thenReturn(List.of());
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> {
            Appointment a = inv.getArgument(0);
            a.setId(100L);
            return a;
        });
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(200L);
            return p;
        });

        BookAppointmentRequest req = new BookAppointmentRequest(1L, null, nextMonday, LocalTime.of(10, 0), "Routine checkup");
        AppointmentDto result = appointmentService.bookAppointment(patient, req);

        assertEquals(AppointmentStatus.BOOKED, result.status());
        assertEquals(PaymentStatus.PENDING, result.paymentStatus());
        assertEquals(new BigDecimal("150.00"), result.fee());
        assertEquals(LocalTime.of(10, 30), result.endTime());
        verify(paymentRepository, times(1)).save(any(Payment.class));
    }

    @Test
    void bookAppointment_rejectsConflictingDoctorSlot() {
        Appointment existing = new Appointment();
        existing.setId(99L);
        existing.setStartTime(LocalTime.of(10, 0));
        existing.setEndTime(LocalTime.of(10, 30));
        existing.setStatus(AppointmentStatus.BOOKED);

        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(leaveRequestRepository.findActiveLeavesForDoctorOnDate(1L, LeaveStatus.APPROVED, nextMonday))
                .thenReturn(List.of());
        when(scheduleRepository.findByDoctorIdAndDayOfWeek(1L, DayOfWeek.MONDAY))
                .thenReturn(Optional.of(mondaySchedule()));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNot(1L, nextMonday, AppointmentStatus.CANCELLED))
                .thenReturn(List.of(existing));

        BookAppointmentRequest req = new BookAppointmentRequest(1L, null, nextMonday, LocalTime.of(10, 0), "Overlap test");
        ApiException ex = assertThrows(ApiException.class, () -> appointmentService.bookAppointment(patient, req));
        assertTrue(ex.getMessage().toLowerCase().contains("already booked"));
    }

    @Test
    void bookAppointment_rejectsWhenDoctorOnApprovedLeave() {
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(leaveRequestRepository.findActiveLeavesForDoctorOnDate(1L, LeaveStatus.APPROVED, nextMonday))
                .thenReturn(List.of(new LeaveRequest()));

        BookAppointmentRequest req = new BookAppointmentRequest(1L, null, nextMonday, LocalTime.of(10, 0), "Leave test");
        ApiException ex = assertThrows(ApiException.class, () -> appointmentService.bookAppointment(patient, req));
        assertTrue(ex.getMessage().toLowerCase().contains("leave"));
    }

    @Test
    void cancelAppointment_refundsPaidPayment() {
        Appointment appt = new Appointment();
        appt.setId(50L);
        appt.setPatient(patient);
        appt.setDoctor(doctor);
        appt.setAppointmentDate(nextMonday);
        appt.setStartTime(LocalTime.of(9, 0));
        appt.setEndTime(LocalTime.of(9, 30));
        appt.setStatus(AppointmentStatus.BOOKED);
        appt.setFee(new BigDecimal("150.00"));

        Payment payment = new Payment();
        payment.setId(60L);
        payment.setAppointment(appt);
        payment.setPatient(patient);
        payment.setAmount(new BigDecimal("150.00"));
        payment.setStatus(PaymentStatus.PAID);

        when(appointmentRepository.findById(50L)).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(paymentRepository.findByAppointmentId(50L)).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(prescriptionRepository.findByAppointmentId(50L)).thenReturn(Optional.empty());

        AppointmentDto result = appointmentService.cancelAppointment(50L, patient);
        assertEquals(AppointmentStatus.CANCELLED, result.status());
        assertEquals(PaymentStatus.REFUNDED, result.paymentStatus());
    }

    @Test
    void getAvailableSlots_returnsBlockedSlotsAsUnavailable() {
        Appointment booked = new Appointment();
        booked.setStartTime(LocalTime.of(9, 30));
        booked.setEndTime(LocalTime.of(10, 0));
        booked.setStatus(AppointmentStatus.BOOKED);

        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(leaveRequestRepository.findActiveLeavesForDoctorOnDate(1L, LeaveStatus.APPROVED, nextMonday))
                .thenReturn(List.of());
        when(scheduleRepository.findByDoctorIdAndDayOfWeek(1L, DayOfWeek.MONDAY))
                .thenReturn(Optional.of(mondaySchedule()));
        when(appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNot(1L, nextMonday, AppointmentStatus.CANCELLED))
                .thenReturn(List.of(booked));

        AvailabilityDto availability = appointmentService.getAvailableSlots(1L, nextMonday);
        assertTrue(availability.workingDay());
        assertFalse(availability.onLeave());
        assertEquals(6, availability.slots().size());
        assertFalse(availability.slots().get(1).available());
        assertEquals("Booked", availability.slots().get(1).unavailableReason());
        assertTrue(availability.slots().get(0).available());
    }
}
