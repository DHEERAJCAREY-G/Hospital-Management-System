package com.hospital.service;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final TreatmentRepository treatmentRepository;
    private final DoctorScheduleRepository scheduleRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final PaymentRepository paymentRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final DtoMapper mapper;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            DoctorRepository doctorRepository,
            TreatmentRepository treatmentRepository,
            DoctorScheduleRepository scheduleRepository,
            LeaveRequestRepository leaveRequestRepository,
            PaymentRepository paymentRepository,
            PrescriptionRepository prescriptionRepository,
            DtoMapper mapper) {
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.treatmentRepository = treatmentRepository;
        this.scheduleRepository = scheduleRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.paymentRepository = paymentRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.mapper = mapper;
    }

    public AvailabilityDto getAvailableSlots(Long doctorId, LocalDate date) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> ApiException.notFound("Doctor not found"));

        if (!doctor.isAvailable()) {
            return new AvailabilityDto(doctorId, date, false, false, "Doctor is currently unavailable", List.of());
        }

        List<LeaveRequest> activeLeaves = leaveRequestRepository.findActiveLeavesForDoctorOnDate(
                doctorId, LeaveStatus.APPROVED, date);
        if (!activeLeaves.isEmpty()) {
            return new AvailabilityDto(doctorId, date, true, false, "Doctor is on approved leave on this date", List.of());
        }

        Optional<DoctorSchedule> optSchedule = scheduleRepository.findByDoctorIdAndDayOfWeek(doctorId, date.getDayOfWeek());
        if (optSchedule.isEmpty() || !optSchedule.get().isWorking()) {
            return new AvailabilityDto(doctorId, date, false, false, "Doctor does not work on " + date.getDayOfWeek(), List.of());
        }

        DoctorSchedule schedule = optSchedule.get();
        List<Appointment> existing = appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNot(
                doctorId, date, AppointmentStatus.CANCELLED);

        List<TimeSlotDto> slots = new ArrayList<>();
        LocalTime cursor = schedule.getStartTime();
        int step = schedule.getSlotDurationMinutes();
        LocalTime nowTime = LocalTime.now();
        boolean isToday = date.equals(LocalDate.now());
        boolean isPast = date.isBefore(LocalDate.now());

        while (!cursor.plusMinutes(step).isAfter(schedule.getEndTime())) {
            LocalTime slotStart = cursor;
            LocalTime slotEnd = cursor.plusMinutes(step);

            boolean booked = existing.stream().anyMatch(a ->
                    a.getStartTime().isBefore(slotEnd) && a.getEndTime().isAfter(slotStart));
            boolean slotPassed = isPast || (isToday && slotStart.isBefore(nowTime.plusMinutes(15)));

            boolean available = !booked && !slotPassed;
            String reason = booked ? "Booked" : (slotPassed ? "Past" : null);
            slots.add(new TimeSlotDto(slotStart, slotEnd, available, reason));

            cursor = slotEnd;
        }

        return new AvailabilityDto(doctorId, date, false, true, "OK", slots);
    }

    @Transactional
    public AppointmentDto bookAppointment(User patient, BookAppointmentRequest req) {
        if (req.appointmentDate().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Cannot book an appointment in the past");
        }

        Doctor doctor = doctorRepository.findById(req.doctorId())
                .orElseThrow(() -> ApiException.notFound("Doctor not found"));
        if (!doctor.isAvailable()) {
            throw ApiException.badRequest("Selected doctor is currently unavailable");
        }

        Treatment treatment = null;
        if (req.treatmentId() != null) {
            treatment = treatmentRepository.findById(req.treatmentId())
                    .orElseThrow(() -> ApiException.notFound("Treatment not found"));
        }

        validateDoctorAvailability(doctor.getId(), req.appointmentDate(), req.startTime(), null);

        DoctorSchedule schedule = scheduleRepository
                .findByDoctorIdAndDayOfWeek(doctor.getId(), req.appointmentDate().getDayOfWeek())
                .orElseThrow(() -> ApiException.badRequest("Doctor schedule not configured"));
        LocalTime endTime = req.startTime().plusMinutes(schedule.getSlotDurationMinutes());

        // Prevent patient double-booking at same time
        List<Appointment> patientSameDay = appointmentRepository.findByPatientIdAndAppointmentDateAndStatusNot(
                patient.getId(), req.appointmentDate(), AppointmentStatus.CANCELLED);
        boolean patientConflict = patientSameDay.stream().anyMatch(a ->
                a.getStartTime().isBefore(endTime) && a.getEndTime().isAfter(req.startTime()));
        if (patientConflict) {
            throw ApiException.conflict("You already have another appointment scheduled during this time slot");
        }

        BigDecimal fee = treatment != null ? treatment.getBaseCost() : doctor.getConsultationFee();

        Appointment appt = new Appointment();
        appt.setPatient(patient);
        appt.setDoctor(doctor);
        appt.setTreatment(treatment);
        appt.setAppointmentDate(req.appointmentDate());
        appt.setStartTime(req.startTime());
        appt.setEndTime(endTime);
        appt.setStatus(AppointmentStatus.BOOKED);
        appt.setReason(req.reason());
        appt.setFee(fee);
        appt = appointmentRepository.save(appt);

        Payment payment = new Payment();
        payment.setAppointment(appt);
        payment.setPatient(patient);
        payment.setAmount(fee);
        payment.setStatus(PaymentStatus.PENDING);
        payment = paymentRepository.save(payment);

        return mapper.toAppointmentDto(appt, payment, null);
    }

    @Transactional
    public AppointmentDto cancelAppointment(Long appointmentId, User requester) {
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> ApiException.notFound("Appointment not found"));

        boolean isOwner = appt.getPatient().getId().equals(requester.getId());
        boolean isAdmin = requester.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw ApiException.forbidden("You are not allowed to cancel this appointment");
        }
        if (appt.getStatus() == AppointmentStatus.COMPLETED) {
            throw ApiException.badRequest("Completed appointments cannot be cancelled");
        }
        if (appt.getStatus() == AppointmentStatus.CANCELLED) {
            throw ApiException.badRequest("Appointment is already cancelled");
        }

        appt.setStatus(AppointmentStatus.CANCELLED);
        appt = appointmentRepository.save(appt);

        Payment payment = paymentRepository.findByAppointmentId(appt.getId()).orElse(null);
        if (payment != null && payment.getStatus() == PaymentStatus.PAID) {
            payment.setStatus(PaymentStatus.REFUNDED);
            payment = paymentRepository.save(payment);
        }

        Prescription rx = prescriptionRepository.findByAppointmentId(appt.getId()).orElse(null);
        return mapper.toAppointmentDto(appt, payment, rx);
    }

    @Transactional
    public AppointmentDto rescheduleAppointment(Long appointmentId, RescheduleRequest req) {
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> ApiException.notFound("Appointment not found"));

        if (appt.getStatus() == AppointmentStatus.COMPLETED || appt.getStatus() == AppointmentStatus.CANCELLED) {
            throw ApiException.badRequest("Only active appointments can be rescheduled");
        }
        if (req.appointmentDate().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("Cannot reschedule to a past date");
        }

        Doctor targetDoctor = req.doctorId() != null
                ? doctorRepository.findById(req.doctorId())
                    .orElseThrow(() -> ApiException.notFound("Target doctor not found"))
                : appt.getDoctor();

        if (!targetDoctor.isAvailable()) {
            throw ApiException.badRequest("Target doctor is currently unavailable");
        }

        validateDoctorAvailability(targetDoctor.getId(), req.appointmentDate(), req.startTime(), appt.getId());

        DoctorSchedule schedule = scheduleRepository
                .findByDoctorIdAndDayOfWeek(targetDoctor.getId(), req.appointmentDate().getDayOfWeek())
                .orElseThrow(() -> ApiException.badRequest("Doctor schedule not configured"));

        appt.setDoctor(targetDoctor);
        appt.setAppointmentDate(req.appointmentDate());
        appt.setStartTime(req.startTime());
        appt.setEndTime(req.startTime().plusMinutes(schedule.getSlotDurationMinutes()));
        appt.setStatus(AppointmentStatus.RESCHEDULED);
        if (req.notes() != null && !req.notes().isBlank()) {
            appt.setNotes(req.notes());
        }
        appt = appointmentRepository.save(appt);

        Payment payment = paymentRepository.findByAppointmentId(appt.getId()).orElse(null);
        Prescription rx = prescriptionRepository.findByAppointmentId(appt.getId()).orElse(null);
        return mapper.toAppointmentDto(appt, payment, rx);
    }

    @Transactional
    public AppointmentDto markCompleted(Long appointmentId, Doctor doctor) {
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> ApiException.notFound("Appointment not found"));
        if (!appt.getDoctor().getId().equals(doctor.getId())) {
            throw ApiException.forbidden("You can only complete your own appointments");
        }
        if (appt.getStatus() == AppointmentStatus.CANCELLED) {
            throw ApiException.badRequest("Cancelled appointments cannot be marked completed");
        }
        appt.setStatus(AppointmentStatus.COMPLETED);
        appt = appointmentRepository.save(appt);

        Payment payment = paymentRepository.findByAppointmentId(appt.getId()).orElse(null);
        Prescription rx = prescriptionRepository.findByAppointmentId(appt.getId()).orElse(null);
        return mapper.toAppointmentDto(appt, payment, rx);
    }

    public List<AppointmentDto> getPatientAppointments(Long patientId) {
        return appointmentRepository.findByPatientIdOrderByAppointmentDateDescStartTimeDesc(patientId)
                .stream().map(this::enrich).toList();
    }

    public List<AppointmentDto> getDoctorAppointments(Long doctorId, LocalDate dateFilter) {
        List<Appointment> list = dateFilter != null
                ? appointmentRepository.findByDoctorIdAndAppointmentDate(doctorId, dateFilter)
                : appointmentRepository.findByDoctorIdOrderByAppointmentDateDescStartTimeDesc(doctorId);
        return list.stream().map(this::enrich).toList();
    }

    public List<AppointmentDto> getAllAppointments() {
        return appointmentRepository.findAllByOrderByAppointmentDateDescStartTimeDesc()
                .stream().map(this::enrich).toList();
    }

    public AppointmentDto enrich(Appointment a) {
        Payment p = paymentRepository.findByAppointmentId(a.getId()).orElse(null);
        Prescription rx = prescriptionRepository.findByAppointmentId(a.getId()).orElse(null);
        return mapper.toAppointmentDto(a, p, rx);
    }

    private void validateDoctorAvailability(Long doctorId, LocalDate date, LocalTime startTime, Long excludeAppointmentId) {
        if (!leaveRequestRepository.findActiveLeavesForDoctorOnDate(doctorId, LeaveStatus.APPROVED, date).isEmpty()) {
            throw ApiException.conflict("Doctor is on approved leave on " + date);
        }

        DoctorSchedule schedule = scheduleRepository
                .findByDoctorIdAndDayOfWeek(doctorId, date.getDayOfWeek())
                .orElseThrow(() -> ApiException.badRequest("Doctor does not work on " + date.getDayOfWeek()));

        if (!schedule.isWorking()) {
            throw ApiException.badRequest("Doctor is off on " + date.getDayOfWeek());
        }

        LocalTime endTime = startTime.plusMinutes(schedule.getSlotDurationMinutes());
        if (startTime.isBefore(schedule.getStartTime()) || endTime.isAfter(schedule.getEndTime())) {
            throw ApiException.badRequest(String.format(
                    "Selected time is outside doctor's working hours (%s - %s)",
                    schedule.getStartTime(), schedule.getEndTime()));
        }

        List<Appointment> existing = appointmentRepository.findByDoctorIdAndAppointmentDateAndStatusNot(
                doctorId, date, AppointmentStatus.CANCELLED);

        boolean conflict = existing.stream()
                .filter(a -> excludeAppointmentId == null || !a.getId().equals(excludeAppointmentId))
                .anyMatch(a -> a.getStartTime().isBefore(endTime) && a.getEndTime().isAfter(startTime));
        if (conflict) {
            throw ApiException.conflict("Selected time slot is already booked");
        }
    }
}
