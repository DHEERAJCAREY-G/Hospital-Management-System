package com.hospital.service;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.AppointmentRepository;
import com.hospital.repository.PaymentRepository;
import com.hospital.repository.PrescriptionRepository;
import com.hospital.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final AppointmentRepository appointmentRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final DtoMapper mapper;

    public PrescriptionService(
            PrescriptionRepository prescriptionRepository,
            AppointmentRepository appointmentRepository,
            PaymentRepository paymentRepository,
            UserRepository userRepository,
            DtoMapper mapper) {
        this.prescriptionRepository = prescriptionRepository;
        this.appointmentRepository = appointmentRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
    }

    @Transactional
    public PrescriptionDto writePrescription(Doctor doctor, CreatePrescriptionRequest req) {
        Appointment appt = appointmentRepository.findById(req.appointmentId())
                .orElseThrow(() -> ApiException.notFound("Appointment not found"));

        if (!appt.getDoctor().getId().equals(doctor.getId())) {
            throw ApiException.forbidden("You can only write prescriptions for your own appointments");
        }
        if (appt.getStatus() == AppointmentStatus.CANCELLED) {
            throw ApiException.badRequest("Cannot issue a prescription for a cancelled appointment");
        }
        if (prescriptionRepository.findByAppointmentId(appt.getId()).isPresent()) {
            throw ApiException.conflict("A prescription has already been issued for this appointment");
        }

        Prescription rx = new Prescription();
        rx.setAppointment(appt);
        rx.setDoctor(doctor);
        rx.setPatient(appt.getPatient());
        rx.setDiagnosis(req.diagnosis().trim());
        rx.setMedicationsJson(mapper.serializeMedications(req.medications()));
        rx.setClinicalNotes(req.clinicalNotes());
        rx.setFollowUpDate(req.followUpDate());
        rx.setIssuedAt(LocalDateTime.now());
        rx = prescriptionRepository.save(rx);

        // Automatically mark appointment completed when doctor writes prescription
        if (appt.getStatus() != AppointmentStatus.COMPLETED) {
            appt.setStatus(AppointmentStatus.COMPLETED);
            appointmentRepository.save(appt);
        }

        return mapper.toPrescriptionDto(rx);
    }

    public List<PrescriptionDto> getPatientPrescriptions(Long patientId) {
        return prescriptionRepository.findByPatientIdOrderByIssuedAtDesc(patientId)
                .stream().map(mapper::toPrescriptionDto).toList();
    }

    public List<PrescriptionDto> getDoctorPrescriptions(Long doctorId) {
        return prescriptionRepository.findByDoctorIdOrderByIssuedAtDesc(doctorId)
                .stream().map(mapper::toPrescriptionDto).toList();
    }

    public PatientHistoryDto getPatientHistory(Long patientId) {
        User patient = userRepository.findById(patientId)
                .orElseThrow(() -> ApiException.notFound("Patient not found"));
        if (patient.getRole() != Role.PATIENT) {
            throw ApiException.badRequest("Selected user is not a patient");
        }

        List<AppointmentDto> appointments = appointmentRepository
                .findByPatientIdOrderByAppointmentDateDescStartTimeDesc(patientId)
                .stream()
                .map(a -> {
                    Payment pay = paymentRepository.findByAppointmentId(a.getId()).orElse(null);
                    Prescription rx = prescriptionRepository.findByAppointmentId(a.getId()).orElse(null);
                    return mapper.toAppointmentDto(a, pay, rx);
                }).toList();

        List<PrescriptionDto> prescriptions = prescriptionRepository
                .findByPatientIdOrderByIssuedAtDesc(patientId)
                .stream().map(mapper::toPrescriptionDto).toList();

        return new PatientHistoryDto(
                patient.getId(),
                patient.getFullName(),
                patient.getEmail(),
                patient.getPhone(),
                patient.getDateOfBirth(),
                patient.getGender(),
                patient.getBloodGroup(),
                patient.getAddress(),
                appointments,
                prescriptions
        );
    }

    public List<PatientHistoryDto> getPatientsForDoctor(Doctor doctor) {
        return appointmentRepository.findByDoctorIdOrderByAppointmentDateDescStartTimeDesc(doctor.getId())
                .stream()
                .map(Appointment::getPatient)
                .distinct()
                .map(p -> getPatientHistory(p.getId()))
                .toList();
    }
}
