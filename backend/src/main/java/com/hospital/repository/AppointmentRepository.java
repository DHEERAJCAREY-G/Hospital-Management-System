package com.hospital.repository;

import com.hospital.model.Appointment;
import com.hospital.model.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByPatientIdOrderByAppointmentDateDescStartTimeDesc(Long patientId);
    List<Appointment> findByDoctorIdOrderByAppointmentDateDescStartTimeDesc(Long doctorId);
    List<Appointment> findByDoctorIdAndAppointmentDate(Long doctorId, LocalDate date);
    List<Appointment> findByDoctorIdAndAppointmentDateAndStatusNot(Long doctorId, LocalDate date, AppointmentStatus status);
    List<Appointment> findByPatientIdAndAppointmentDateAndStatusNot(Long patientId, LocalDate date, AppointmentStatus status);
    List<Appointment> findByDoctorIdAndAppointmentDateBetweenAndStatusIn(
            Long doctorId, LocalDate start, LocalDate end, List<AppointmentStatus> statuses);
    List<Appointment> findByDoctorIdAndPatientIdOrderByAppointmentDateDescStartTimeDesc(Long doctorId, Long patientId);
    List<Appointment> findAllByOrderByAppointmentDateDescStartTimeDesc();
    List<Appointment> findByStatusOrderByAppointmentDateAscStartTimeAsc(AppointmentStatus status);
}
