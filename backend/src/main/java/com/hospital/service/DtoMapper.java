package com.hospital.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hospital.dto.AuthDtos.UserSummary;
import com.hospital.dto.HospitalDtos.*;
import com.hospital.model.*;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.Comparator;
import java.util.List;

@Component
public class DtoMapper {

    private final ObjectMapper objectMapper;

    public DtoMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public UserSummary toUserSummary(User user, Doctor doctor) {
        return new UserSummary(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPhone(),
                user.getDateOfBirth(),
                user.getGender(),
                user.getAddress(),
                user.getBloodGroup(),
                user.getRole(),
                doctor != null ? doctor.getId() : null,
                doctor != null ? doctor.getDepartment().getName() : null
        );
    }

    public DepartmentDto toDepartmentDto(Department dept, long doctorCount) {
        return new DepartmentDto(
                dept.getId(),
                dept.getName(),
                dept.getDescription(),
                dept.getIcon(),
                dept.getFloor(),
                doctorCount
        );
    }

    public TreatmentDto toTreatmentDto(Treatment t) {
        return new TreatmentDto(
                t.getId(),
                t.getDepartment().getId(),
                t.getDepartment().getName(),
                t.getName(),
                t.getDescription(),
                t.getBaseCost(),
                t.getDurationMinutes()
        );
    }

    public DoctorScheduleDto toScheduleDto(DoctorSchedule s) {
        return new DoctorScheduleDto(
                s.getId(),
                s.getDayOfWeek(),
                s.getStartTime(),
                s.getEndTime(),
                s.getSlotDurationMinutes(),
                s.isWorking()
        );
    }

    public DoctorDto toDoctorDto(Doctor d, List<DoctorSchedule> schedules) {
        List<DoctorScheduleDto> scheduleDtos = schedules == null ? List.of() :
                schedules.stream()
                        .sorted(Comparator.comparing(DoctorSchedule::getDayOfWeek))
                        .map(this::toScheduleDto)
                        .toList();

        return new DoctorDto(
                d.getId(),
                d.getUser().getId(),
                d.getUser().getFullName(),
                d.getUser().getEmail(),
                d.getUser().getPhone(),
                d.getDepartment().getId(),
                d.getDepartment().getName(),
                d.getSpecialization(),
                d.getQualification(),
                d.getExperienceYears(),
                d.getConsultationFee(),
                d.getBio(),
                d.getRoomNumber(),
                d.getRating(),
                d.getAnnualLeaveLimit(),
                d.getMonthlyLeaveLimit(),
                d.isAvailable(),
                scheduleDtos
        );
    }

    public AppointmentDto toAppointmentDto(Appointment a, Payment payment, Prescription prescription) {
        return new AppointmentDto(
                a.getId(),
                a.getPatient().getId(),
                a.getPatient().getFullName(),
                a.getPatient().getEmail(),
                a.getPatient().getPhone(),
                a.getPatient().getBloodGroup(),
                a.getDoctor().getId(),
                a.getDoctor().getUser().getFullName(),
                a.getDoctor().getSpecialization(),
                a.getDoctor().getDepartment().getId(),
                a.getDoctor().getDepartment().getName(),
                a.getDoctor().getRoomNumber(),
                a.getTreatment() != null ? a.getTreatment().getId() : null,
                a.getTreatment() != null ? a.getTreatment().getName() : "General Consultation",
                a.getAppointmentDate(),
                a.getStartTime(),
                a.getEndTime(),
                a.getStatus(),
                a.getReason(),
                a.getNotes(),
                a.getFee(),
                payment != null ? payment.getStatus() : PaymentStatus.PENDING,
                payment != null ? payment.getId() : null,
                prescription != null,
                prescription != null ? prescription.getId() : null,
                a.getCreatedAt()
        );
    }

    public PaymentDto toPaymentDto(Payment p) {
        Appointment a = p.getAppointment();
        return new PaymentDto(
                p.getId(),
                a.getId(),
                p.getPatient().getId(),
                p.getPatient().getFullName(),
                a.getDoctor().getUser().getFullName(),
                a.getDoctor().getDepartment().getName(),
                a.getTreatment() != null ? a.getTreatment().getName() : "General Consultation",
                a.getAppointmentDate(),
                a.getStartTime(),
                p.getAmount(),
                p.getStatus(),
                p.getPaymentMethod(),
                p.getTransactionRef(),
                p.getPaidAt(),
                p.getCreatedAt()
        );
    }

    public PrescriptionDto toPrescriptionDto(Prescription p) {
        List<MedicationItem> meds = parseMedications(p.getMedicationsJson());
        return new PrescriptionDto(
                p.getId(),
                p.getAppointment().getId(),
                p.getAppointment().getAppointmentDate(),
                p.getDoctor().getId(),
                p.getDoctor().getUser().getFullName(),
                p.getDoctor().getSpecialization(),
                p.getDoctor().getDepartment().getName(),
                p.getPatient().getId(),
                p.getPatient().getFullName(),
                p.getPatient().getEmail(),
                p.getPatient().getBloodGroup(),
                p.getDiagnosis(),
                meds,
                p.getClinicalNotes(),
                p.getFollowUpDate(),
                p.getIssuedAt()
        );
    }

    public String serializeMedications(List<MedicationItem> meds) {
        try {
            return objectMapper.writeValueAsString(meds);
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to serialize medications", e);
        }
    }

    public List<MedicationItem> parseMedications(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }
}
