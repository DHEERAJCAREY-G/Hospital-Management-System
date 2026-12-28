package com.hospital.service;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.model.*;
import com.hospital.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final DepartmentRepository departmentRepository;
    private final AppointmentRepository appointmentRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final PaymentRepository paymentRepository;

    public DashboardService(
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            DepartmentRepository departmentRepository,
            AppointmentRepository appointmentRepository,
            LeaveRequestRepository leaveRequestRepository,
            PaymentRepository paymentRepository) {
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
        this.departmentRepository = departmentRepository;
        this.appointmentRepository = appointmentRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.paymentRepository = paymentRepository;
    }

    public DashboardAnalyticsDto getAdminAnalytics() {
        List<User> patients = userRepository.findByRole(Role.PATIENT);
        List<Doctor> doctors = doctorRepository.findAll();
        List<Department> departments = departmentRepository.findAll();
        List<Appointment> appointments = appointmentRepository.findAll();
        List<LeaveRequest> leaves = leaveRequestRepository.findAll();
        List<Payment> payments = paymentRepository.findAll();

        LocalDate today = LocalDate.now();
        long todayCount = appointments.stream()
                .filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() != AppointmentStatus.CANCELLED)
                .count();
        long pendingLeaves = leaves.stream()
                .filter(l -> l.getStatus() == LeaveStatus.PENDING)
                .count();
        long needsReschedule = appointments.stream()
                .filter(a -> a.getStatus() == AppointmentStatus.NEEDS_RESCHEDULE)
                .count();

        BigDecimal totalRevenue = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PAID)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal pendingRevenue = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PENDING)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<Long, BigDecimal> apptPaymentMap = new HashMap<>();
        for (Payment p : payments) {
            if (p.getStatus() == PaymentStatus.PAID) {
                apptPaymentMap.put(p.getAppointment().getId(), p.getAmount());
            }
        }

        List<DepartmentStatDto> deptStats = departments.stream().map(dept -> {
            long docCount = doctors.stream().filter(d -> d.getDepartment().getId().equals(dept.getId())).count();
            List<Appointment> deptAppts = appointments.stream()
                    .filter(a -> a.getDoctor().getDepartment().getId().equals(dept.getId()))
                    .toList();
            long completed = deptAppts.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
            BigDecimal rev = deptAppts.stream()
                    .map(a -> apptPaymentMap.getOrDefault(a.getId(), BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            return new DepartmentStatDto(dept.getId(), dept.getName(), docCount, deptAppts.size(), completed, rev);
        }).toList();

        List<DoctorStatDto> doctorStats = doctors.stream().map(doc -> {
            List<Appointment> docAppts = appointments.stream()
                    .filter(a -> a.getDoctor().getId().equals(doc.getId()))
                    .toList();
            long completed = docAppts.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
            long upcoming = docAppts.stream()
                    .filter(a -> !a.getAppointmentDate().isBefore(today)
                              && (a.getStatus() == AppointmentStatus.BOOKED || a.getStatus() == AppointmentStatus.RESCHEDULED))
                    .count();
            long leaveDays = leaves.stream()
                    .filter(l -> l.getDoctor().getId().equals(doc.getId()) && l.getStatus() == LeaveStatus.APPROVED)
                    .mapToLong(LeaveRequest::getTotalDays)
                    .sum();
            BigDecimal rev = docAppts.stream()
                    .map(a -> apptPaymentMap.getOrDefault(a.getId(), BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            return new DoctorStatDto(doc.getId(), doc.getUser().getFullName(), doc.getDepartment().getName(),
                    docAppts.size(), completed, upcoming, leaveDays, rev);
        }).toList();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (AppointmentStatus st : AppointmentStatus.values()) {
            long count = appointments.stream().filter(a -> a.getStatus() == st).count();
            byStatus.put(st.name(), count);
        }

        return new DashboardAnalyticsDto(
                patients.size(),
                doctors.size(),
                appointments.size(),
                todayCount,
                pendingLeaves,
                needsReschedule,
                totalRevenue,
                pendingRevenue,
                deptStats,
                doctorStats,
                byStatus
        );
    }
}
