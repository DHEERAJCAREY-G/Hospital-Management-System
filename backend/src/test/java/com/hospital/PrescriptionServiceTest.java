package com.hospital;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hospital.dto.HospitalDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.AppointmentRepository;
import com.hospital.repository.PaymentRepository;
import com.hospital.repository.PrescriptionRepository;
import com.hospital.repository.UserRepository;
import com.hospital.service.DtoMapper;
import com.hospital.service.PrescriptionService;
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
class PrescriptionServiceTest {

    @Mock private PrescriptionRepository prescriptionRepository;
    @Mock private AppointmentRepository appointmentRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private UserRepository userRepository;

    private PrescriptionService prescriptionService;
    private Doctor doctor;
    private User patient;
    private Appointment appointment;

    @BeforeEach
    void setUp() {
        prescriptionService = new PrescriptionService(
                prescriptionRepository, appointmentRepository, paymentRepository,
                userRepository, new DtoMapper(new ObjectMapper())
        );

        Department dept = new Department();
        dept.setName("Neurology");

        User docUser = new User();
        docUser.setFullName("Dr. Meera Patel");
        doctor = new Doctor();
        doctor.setId(5L);
        doctor.setUser(docUser);
        doctor.setDepartment(dept);
        doctor.setSpecialization("Neurology");

        patient = new User();
        patient.setId(8L);
        patient.setFullName("Priya Kapoor");
        patient.setEmail("priya@mednexus.com");
        patient.setRole(Role.PATIENT);

        appointment = new Appointment();
        appointment.setId(42L);
        appointment.setDoctor(doctor);
        appointment.setPatient(patient);
        appointment.setAppointmentDate(LocalDate.now());
        appointment.setStatus(AppointmentStatus.BOOKED);
    }

    @Test
    void writePrescription_savesMedicationsAndCompletesAppointment() {
        when(appointmentRepository.findById(42L)).thenReturn(Optional.of(appointment));
        when(prescriptionRepository.findByAppointmentId(42L)).thenReturn(Optional.empty());
        when(prescriptionRepository.save(any(Prescription.class))).thenAnswer(inv -> {
            Prescription p = inv.getArgument(0);
            p.setId(90L);
            return p;
        });

        CreatePrescriptionRequest req = new CreatePrescriptionRequest(
                42L,
                "Tension Headache",
                List.of(new MedicationItem("Paracetamol", "500 mg", "Twice daily", "3 days", "After food")),
                "Adequate hydration and rest.",
                LocalDate.now().plusDays(14)
        );

        PrescriptionDto dto = prescriptionService.writePrescription(doctor, req);
        assertEquals(90L, dto.id());
        assertEquals("Tension Headache", dto.diagnosis());
        assertEquals(1, dto.medications().size());
        assertEquals("Paracetamol", dto.medications().get(0).name());
        assertEquals(AppointmentStatus.COMPLETED, appointment.getStatus());
        verify(appointmentRepository).save(appointment);
    }

    @Test
    void writePrescription_rejectsWrongDoctor() {
        Doctor otherDoctor = new Doctor();
        otherDoctor.setId(99L);
        when(appointmentRepository.findById(42L)).thenReturn(Optional.of(appointment));

        CreatePrescriptionRequest req = new CreatePrescriptionRequest(
                42L, "Test", List.of(new MedicationItem("Med", "10mg", "OD", "5d", "")), null, null);
        assertThrows(ApiException.class, () -> prescriptionService.writePrescription(otherDoctor, req));
    }
}
