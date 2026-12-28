package com.hospital;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hospital.dto.HospitalDtos.PaymentDto;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.PaymentRepository;
import com.hospital.service.DtoMapper;
import com.hospital.service.PaymentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock private PaymentRepository paymentRepository;
    private PaymentService paymentService;
    private User patient;
    private Payment pendingPayment;

    @BeforeEach
    void setUp() {
        paymentService = new PaymentService(paymentRepository, new DtoMapper(new ObjectMapper()));

        patient = new User();
        patient.setId(7L);
        patient.setFullName("Rohan Verma");

        Department dept = new Department();
        dept.setName("Cardiology");
        User docUser = new User();
        docUser.setFullName("Dr. Arjun Sharma");
        Doctor doctor = new Doctor();
        doctor.setUser(docUser);
        doctor.setDepartment(dept);

        Appointment appt = new Appointment();
        appt.setId(3L);
        appt.setDoctor(doctor);
        appt.setAppointmentDate(LocalDate.now().plusDays(2));
        appt.setStartTime(LocalTime.of(10, 0));

        pendingPayment = new Payment();
        pendingPayment.setId(15L);
        pendingPayment.setAppointment(appt);
        pendingPayment.setPatient(patient);
        pendingPayment.setAmount(new BigDecimal("180.00"));
        pendingPayment.setStatus(PaymentStatus.PENDING);
    }

    @Test
    void processPayment_marksInvoicePaidWithTransactionRef() {
        when(paymentRepository.findById(15L)).thenReturn(Optional.of(pendingPayment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentDto dto = paymentService.processPayment(15L, patient, "upi");
        assertEquals(PaymentStatus.PAID, dto.status());
        assertEquals("UPI", dto.paymentMethod());
        assertNotNull(dto.transactionRef());
        assertTrue(dto.transactionRef().startsWith("TXN-"));
        assertNotNull(dto.paidAt());
    }

    @Test
    void processPayment_rejectsAlreadyPaidInvoice() {
        pendingPayment.setStatus(PaymentStatus.PAID);
        when(paymentRepository.findById(15L)).thenReturn(Optional.of(pendingPayment));

        assertThrows(ApiException.class, () -> paymentService.processPayment(15L, patient, "CARD"));
    }

    @Test
    void processPayment_rejectsOtherPatient() {
        User stranger = new User();
        stranger.setId(999L);
        when(paymentRepository.findById(15L)).thenReturn(Optional.of(pendingPayment));

        assertThrows(ApiException.class, () -> paymentService.processPayment(15L, stranger, "CARD"));
    }
}
