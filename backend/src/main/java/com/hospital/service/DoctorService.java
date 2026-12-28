package com.hospital.service;

import com.hospital.dto.HospitalDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.*;
import com.hospital.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final DepartmentRepository departmentRepository;
    private final TreatmentRepository treatmentRepository;
    private final DoctorScheduleRepository scheduleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;

    public DoctorService(
            DoctorRepository doctorRepository,
            DepartmentRepository departmentRepository,
            TreatmentRepository treatmentRepository,
            DoctorScheduleRepository scheduleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            DtoMapper mapper) {
        this.doctorRepository = doctorRepository;
        this.departmentRepository = departmentRepository;
        this.treatmentRepository = treatmentRepository;
        this.scheduleRepository = scheduleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    public List<DepartmentDto> getAllDepartments() {
        return departmentRepository.findAll().stream()
                .map(d -> mapper.toDepartmentDto(d, doctorRepository.countByDepartmentId(d.getId())))
                .toList();
    }

    @Transactional
    public DepartmentDto createDepartment(DepartmentRequest req) {
        if (departmentRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw ApiException.conflict("Department already exists: " + req.name());
        }
        Department dept = new Department();
        dept.setName(req.name().trim());
        dept.setDescription(req.description());
        dept.setIcon(req.icon() != null ? req.icon() : "Stethoscope");
        dept.setFloor(req.floor() != null ? req.floor() : "Ground Floor");
        return mapper.toDepartmentDto(departmentRepository.save(dept), 0);
    }

    public List<TreatmentDto> getTreatments(Long departmentId) {
        List<Treatment> list = departmentId != null
                ? treatmentRepository.findByDepartmentId(departmentId)
                : treatmentRepository.findAll();
        return list.stream().map(mapper::toTreatmentDto).toList();
    }

    @Transactional
    public TreatmentDto createTreatment(TreatmentRequest req) {
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        Treatment t = new Treatment();
        t.setDepartment(dept);
        t.setName(req.name().trim());
        t.setDescription(req.description());
        t.setBaseCost(req.baseCost());
        t.setDurationMinutes(req.durationMinutes());
        return mapper.toTreatmentDto(treatmentRepository.save(t));
    }

    @Transactional
    public void deleteTreatment(Long id) {
        if (!treatmentRepository.existsById(id)) {
            throw ApiException.notFound("Treatment not found");
        }
        treatmentRepository.deleteById(id);
    }

    public List<DoctorDto> getDoctors(Long departmentId, boolean includeUnavailable) {
        List<Doctor> doctors;
        if (departmentId != null) {
            doctors = doctorRepository.findByDepartmentId(departmentId);
        } else {
            doctors = includeUnavailable ? doctorRepository.findAll() : doctorRepository.findByAvailableTrue();
        }
        return doctors.stream()
                .filter(d -> includeUnavailable || d.isAvailable())
                .map(d -> mapper.toDoctorDto(d, scheduleRepository.findByDoctorId(d.getId())))
                .toList();
    }

    public DoctorDto getDoctorById(Long doctorId) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> ApiException.notFound("Doctor not found"));
        return mapper.toDoctorDto(doctor, scheduleRepository.findByDoctorId(doctor.getId()));
    }

    public Doctor getDoctorEntityByUser(User user) {
        return doctorRepository.findByUserId(user.getId())
                .orElseThrow(() -> ApiException.notFound("Doctor profile not found for user"));
    }

    @Transactional
    public DoctorDto createDoctor(CreateDoctorRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw ApiException.conflict("Email is already registered: " + req.email());
        }
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> ApiException.notFound("Department not found"));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setPhone(req.phone());
        user.setRole(Role.DOCTOR);
        user.setActive(true);
        user = userRepository.save(user);

        Doctor doctor = new Doctor();
        doctor.setUser(user);
        doctor.setDepartment(dept);
        doctor.setSpecialization(req.specialization().trim());
        doctor.setQualification(req.qualification());
        doctor.setExperienceYears(req.experienceYears());
        doctor.setConsultationFee(req.consultationFee());
        doctor.setBio(req.bio());
        doctor.setRoomNumber(req.roomNumber());
        doctor.setAnnualLeaveLimit(req.annualLeaveLimit() > 0 ? req.annualLeaveLimit() : 15);
        doctor.setMonthlyLeaveLimit(req.monthlyLeaveLimit() > 0 ? req.monthlyLeaveLimit() : 3);
        doctor.setAvailable(true);
        doctor = doctorRepository.save(doctor);

        List<DoctorSchedule> defaultSchedules = createDefaultSchedules(doctor);
        return mapper.toDoctorDto(doctor, defaultSchedules);
    }

    @Transactional
    public DoctorDto updateDoctor(Long doctorId, UpdateDoctorRequest req) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> ApiException.notFound("Doctor not found"));
        User user = doctor.getUser();

        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.phone() != null) user.setPhone(req.phone());
        userRepository.save(user);

        if (req.departmentId() != null) {
            Department dept = departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> ApiException.notFound("Department not found"));
            doctor.setDepartment(dept);
        }
        if (req.specialization() != null && !req.specialization().isBlank()) doctor.setSpecialization(req.specialization().trim());
        if (req.qualification() != null) doctor.setQualification(req.qualification());
        if (req.experienceYears() != null) doctor.setExperienceYears(req.experienceYears());
        if (req.consultationFee() != null) doctor.setConsultationFee(req.consultationFee());
        if (req.bio() != null) doctor.setBio(req.bio());
        if (req.roomNumber() != null) doctor.setRoomNumber(req.roomNumber());
        if (req.annualLeaveLimit() != null) doctor.setAnnualLeaveLimit(req.annualLeaveLimit());
        if (req.monthlyLeaveLimit() != null) doctor.setMonthlyLeaveLimit(req.monthlyLeaveLimit());
        if (req.available() != null) {
            doctor.setAvailable(req.available());
            user.setActive(true);
        }

        doctor = doctorRepository.save(doctor);
        return mapper.toDoctorDto(doctor, scheduleRepository.findByDoctorId(doctor.getId()));
    }

    public List<DoctorScheduleDto> getDoctorSchedules(Long doctorId) {
        return scheduleRepository.findByDoctorId(doctorId).stream()
                .map(mapper::toScheduleDto)
                .toList();
    }

    @Transactional
    public List<DoctorScheduleDto> updateDoctorSchedules(Long doctorId, UpdateScheduleRequest req) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> ApiException.notFound("Doctor not found"));

        List<DoctorSchedule> updated = new ArrayList<>();
        for (var entry : req.schedules()) {
            if (entry.working() && !entry.endTime().isAfter(entry.startTime())) {
                throw ApiException.badRequest("End time must be after start time for " + entry.dayOfWeek());
            }
            DoctorSchedule schedule = scheduleRepository
                    .findByDoctorIdAndDayOfWeek(doctorId, entry.dayOfWeek())
                    .orElseGet(() -> {
                        DoctorSchedule s = new DoctorSchedule();
                        s.setDoctor(doctor);
                        s.setDayOfWeek(entry.dayOfWeek());
                        return s;
                    });
            schedule.setStartTime(entry.startTime());
            schedule.setEndTime(entry.endTime());
            schedule.setSlotDurationMinutes(entry.slotDurationMinutes());
            schedule.setWorking(entry.working());
            updated.add(scheduleRepository.save(schedule));
        }
        return updated.stream().map(mapper::toScheduleDto).toList();
    }

    public List<DoctorSchedule> createDefaultSchedules(Doctor doctor) {
        List<DoctorSchedule> schedules = new ArrayList<>();
        for (DayOfWeek day : DayOfWeek.values()) {
            DoctorSchedule s = new DoctorSchedule();
            s.setDoctor(doctor);
            s.setDayOfWeek(day);
            if (day == DayOfWeek.SUNDAY) {
                s.setStartTime(LocalTime.of(9, 0));
                s.setEndTime(LocalTime.of(13, 0));
                s.setWorking(false);
            } else if (day == DayOfWeek.SATURDAY) {
                s.setStartTime(LocalTime.of(9, 0));
                s.setEndTime(LocalTime.of(13, 0));
                s.setWorking(true);
            } else {
                s.setStartTime(LocalTime.of(9, 0));
                s.setEndTime(LocalTime.of(17, 0));
                s.setWorking(true);
            }
            s.setSlotDurationMinutes(30);
            schedules.add(scheduleRepository.save(s));
        }
        return schedules;
    }
}
