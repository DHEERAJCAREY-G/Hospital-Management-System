package com.hospital.config;

import com.hospital.dto.HospitalDtos.MedicationItem;
import com.hospital.model.*;
import com.hospital.repository.*;
import com.hospital.service.DoctorService;
import com.hospital.service.DtoMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final DoctorRepository doctorRepository;
    private final TreatmentRepository treatmentRepository;
    private final AppointmentRepository appointmentRepository;
    private final PaymentRepository paymentRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final DoctorService doctorService;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;

    public DataInitializer(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            DoctorRepository doctorRepository,
            TreatmentRepository treatmentRepository,
            AppointmentRepository appointmentRepository,
            PaymentRepository paymentRepository,
            PrescriptionRepository prescriptionRepository,
            LeaveRequestRepository leaveRequestRepository,
            DoctorService doctorService,
            PasswordEncoder passwordEncoder,
            DtoMapper mapper) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.doctorRepository = doctorRepository;
        this.treatmentRepository = treatmentRepository;
        this.appointmentRepository = appointmentRepository;
        this.paymentRepository = paymentRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.doctorService = doctorService;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) return;

        // 1. Admin
        User admin = createUser("admin@mednexus.com", "admin123", "Dr. Sarah Jenkins", Role.ADMIN,
                "+1-555-0100", LocalDate.of(1982, 4, 15), "Female", "O+", "MedNexus HQ, Suite 400");

        // 2. Departments
        Department cardio = createDept("Cardiology", "Heart rhythm, vascular diagnostics, and preventive cardiac care.", "HeartPulse", "Floor 3 - Wing A");
        Department neuro = createDept("Neurology", "Brain, spine, migraine, and peripheral nervous system specialists.", "Brain", "Floor 4 - Wing B");
        Department ortho = createDept("Orthopedics", "Joint preservation, sports injuries, and musculoskeletal surgery.", "Bone", "Floor 2 - Wing A");
        Department pedia = createDept("Pediatrics", "Comprehensive infant, child, and adolescent healthcare.", "Baby", "Floor 1 - Wing C");
        Department derm = createDept("Dermatology", "Medical dermatology, skin allergy diagnostics, and laser care.", "Sparkles", "Floor 2 - Wing B");

        // 3. Treatments
        Treatment tEco = createTreatment(cardio, "Echocardiogram & Consult", "Non-invasive ultrasound evaluation of heart valves and chambers.", "180.00", 45);
        Treatment tEcg = createTreatment(cardio, "ECG Stress Screening", "12-lead resting and exercise electrocardiogram assessment.", "110.00", 30);
        Treatment tCardioConsult = createTreatment(cardio, "Cardiac Risk Consultation", "Lipid review, blood pressure optimization, and preventive plan.", "150.00", 30);

        Treatment tMigraine = createTreatment(neuro, "Migraine & Headache Workup", "Neurological exam and individualized prophylaxis therapy.", "160.00", 30);
        Treatment tEeg = createTreatment(neuro, "EEG Diagnostic Review", "Brain wave study interpretation and follow-up consultation.", "210.00", 45);

        Treatment tKnee = createTreatment(ortho, "Joint & Mobility Assessment", "Targeted evaluation of knee, shoulder, or spine pain.", "140.00", 30);
        Treatment tSports = createTreatment(ortho, "Sports Injury Rehab Plan", "Acute sprain diagnosis and structured recovery protocol.", "155.00", 30);

        Treatment tChildCheck = createTreatment(pedia, "Annual Pediatric Wellness", "Growth milestone tracking, nutrition review, and screening.", "95.00", 30);
        Treatment tImm = createTreatment(pedia, "Immunization Consultation", "Routine vaccination planning and parent guidance.", "80.00", 20);

        Treatment tSkin = createTreatment(derm, "Full Skin Health Screening", "Comprehensive mole mapping and dermatoscopic examination.", "120.00", 30);
        Treatment tAllergy = createTreatment(derm, "Dermatitis & Allergy Care", "Diagnosis and topical regimen for chronic skin conditions.", "130.00", 30);

        // 4. Doctors
        Doctor drSharma = createDoctor("dr.sharma@mednexus.com", "doctor123", "Dr. Arjun Sharma", "+1-555-0201",
                cardio, "Interventional Cardiology", "MD, FACC", 14, "150.00",
                "Senior cardiologist specializing in preventive cardiology, arrhythmias, and minimally invasive interventions.", "301", 4.9, 15, 3);

        Doctor drRao = createDoctor("dr.rao@mednexus.com", "doctor123", "Dr. Vikram Rao", "+1-555-0206",
                cardio, "Heart Failure & Imaging", "MD, DM Cardiology", 10, "140.00",
                "Focused on echocardiography, valvular heart disease, and long-term cardiac rehabilitation.", "304", 4.8, 15, 3);

        Doctor drPatel = createDoctor("dr.patel@mednexus.com", "doctor123", "Dr. Meera Patel", "+1-555-0202",
                neuro, "Headache & Clinical Neurology", "MD, PhD Neurology", 11, "165.00",
                "Experienced neurologist treating complex migraines, epilepsy, and neuropathic conditions.", "402", 4.9, 15, 3);

        Doctor drChen = createDoctor("dr.chen@mednexus.com", "doctor123", "Dr. David Chen", "+1-555-0203",
                ortho, "Sports Medicine & Arthroscopy", "MS Orthopedics", 12, "145.00",
                "Specialist in ligament reconstruction, athletic recovery, and minimally invasive joint care.", "205", 4.8, 15, 3);

        Doctor drNair = createDoctor("dr.nair@mednexus.com", "doctor123", "Dr. Ananya Nair", "+1-555-0204",
                pedia, "General Pediatrics", "MD Pediatrics", 9, "100.00",
                "Dedicated pediatrician known for calm, family-centered care from newborn through teen years.", "112", 4.9, 15, 3);

        Doctor drBrooks = createDoctor("dr.brooks@mednexus.com", "doctor123", "Dr. Elena Brooks", "+1-555-0205",
                derm, "Clinical Dermatology", "MD Dermatology", 8, "125.00",
                "Board-certified dermatologist focused on eczema, acne therapy, and skin cancer screenings.", "218", 4.7, 15, 3);

        // 5. Patients
        User pRohan = createUser("patient@mednexus.com", "patient123", "Rohan Verma", Role.PATIENT,
                "+1-555-0301", LocalDate.of(1993, 8, 22), "Male", "B+", "42 Oakridge Ave, Apt 5B");
        User pPriya = createUser("priya@mednexus.com", "patient123", "Priya Kapoor", Role.PATIENT,
                "+1-555-0302", LocalDate.of(1988, 11, 5), "Female", "A+", "118 Maple St, Suite 2");
        User pAlex = createUser("alex@mednexus.com", "patient123", "Alex Morgan", Role.PATIENT,
                "+1-555-0303", LocalDate.of(1996, 2, 14), "Other", "O-", "75 Riverview Blvd");

        LocalDate today = LocalDate.now();
        LocalDate past1 = previousWeekday(today.minusDays(18));
        LocalDate past2 = previousWeekday(today.minusDays(10));
        LocalDate past3 = previousWeekday(today.minusDays(6));
        LocalDate past4 = previousWeekday(today.minusDays(3));
        LocalDate next1 = nextWeekday(today.plusDays(1));
        LocalDate next2 = nextWeekday(today.plusDays(2));
        LocalDate next3 = nextWeekday(today.plusDays(4));
        LocalDate todayOrNext = today.getDayOfWeek() == DayOfWeek.SUNDAY ? nextWeekday(today) : today;

        // 6. Seed past completed appointments with prescriptions & paid invoices
        Appointment a1 = seedAppointment(pRohan, drSharma, tEco, past1, LocalTime.of(10, 0), AppointmentStatus.COMPLETED,
                "Intermittent chest tightness on stairs", tEco.getBaseCost(), PaymentStatus.PAID, "CARD");
        seedPrescription(a1, "Mild Exercise-Induced Hypertension",
                List.of(
                        new MedicationItem("Amlodipine", "5 mg", "Once daily (Morning)", "30 days", "Take after breakfast"),
                        new MedicationItem("Omega-3 EPA/DHA", "1000 mg", "Once daily", "60 days", "With main meal")
                ),
                "Normal ejection fraction (62%). Reduce sodium intake below 2g/day and monitor home BP twice weekly.",
                today.plusDays(30));

        Appointment a2 = seedAppointment(pRohan, drPatel, tMigraine, past2, LocalTime.of(14, 0), AppointmentStatus.COMPLETED,
                "Recurring unilateral migraines with aura", tMigraine.getBaseCost(), PaymentStatus.PAID, "UPI");
        seedPrescription(a2, "Migraine with Visual Aura",
                List.of(
                        new MedicationItem("Sumatriptan", "50 mg", "As needed at onset", "10 tablets", "Max 2 tablets in 24 hours"),
                        new MedicationItem("Magnesium Glycinate", "400 mg", "Once daily (Bedtime)", "30 days", "Helps prevent frequency")
                ),
                "Maintain headache diary and avoid bright screen strain late at night.",
                today.plusDays(21));

        Appointment a3 = seedAppointment(pPriya, drChen, tKnee, past3, LocalTime.of(11, 0), AppointmentStatus.COMPLETED,
                "Right knee discomfort after running", tKnee.getBaseCost(), PaymentStatus.PAID, "CARD");
        seedPrescription(a3, "Patellofemoral Pain Syndrome",
                List.of(
                        new MedicationItem("Ibuprofen", "400 mg", "Twice daily after meals", "5 days", "Stop if stomach discomfort"),
                        new MedicationItem("Topical Diclofenac Gel", "1%", "Apply 3x daily", "14 days", "Massage gently over anterior knee")
                ),
                "Start quad strengthening exercises. Avoid steep downhill runs for 3 weeks.",
                today.plusDays(14));

        Appointment a4 = seedAppointment(pAlex, drBrooks, tSkin, past4, LocalTime.of(15, 0), AppointmentStatus.COMPLETED,
                "Annual dermatology screening", tSkin.getBaseCost(), PaymentStatus.PAID, "NETBANKING");
        seedPrescription(a4, "Mild Seasonal Atopic Dermatitis",
                List.of(
                        new MedicationItem("Hydrocortisone Cream", "1%", "Twice daily", "7 days", "Apply thin layer to dry patches"),
                        new MedicationItem("Ceramide Barrier Lotion", "Daily", "After shower", "Ongoing", "Fragrance-free moisturizer")
                ),
                "All screened moles appear benign. Continue SPF 50 daily protection.",
                today.plusDays(180));

        // 7. Seed today's & upcoming appointments
        seedAppointment(pRohan, drSharma, tEcg, todayOrNext, LocalTime.of(11, 0), AppointmentStatus.BOOKED,
                "Follow-up ECG and blood pressure check", tEcg.getBaseCost(), PaymentStatus.PENDING, null);
        seedAppointment(pPriya, drSharma, tCardioConsult, next1, LocalTime.of(10, 30), AppointmentStatus.BOOKED,
                "Annual cardiac preventive review", tCardioConsult.getBaseCost(), PaymentStatus.PAID, "UPI");
        seedAppointment(pAlex, drRao, tCardioConsult, next2, LocalTime.of(14, 30), AppointmentStatus.BOOKED,
                "Elevated cholesterol follow-up", tCardioConsult.getBaseCost(), PaymentStatus.PENDING, null);
        seedAppointment(pPriya, drNair, tChildCheck, todayOrNext, LocalTime.of(16, 0), AppointmentStatus.BOOKED,
                "Routine pediatric wellness check", tChildCheck.getBaseCost(), PaymentStatus.PAID, "CARD");
        seedAppointment(pAlex, drChen, tSports, next3, LocalTime.of(9, 30), AppointmentStatus.BOOKED,
                "Shoulder mobility assessment", tSports.getBaseCost(), PaymentStatus.PENDING, null);
        seedAppointment(pRohan, drBrooks, tAllergy, next2, LocalTime.of(11, 30), AppointmentStatus.BOOKED,
                "Mild skin rash evaluation", tAllergy.getBaseCost(), PaymentStatus.PENDING, null);

        // 8. Seed Leave Requests (1 approved earlier, 1 pending overlapping a booked appt so Admin can test live!)
        LocalDate approvedLeaveStart = previousWeekday(today.minusDays(25));
        LeaveRequest approvedLeave = new LeaveRequest();
        approvedLeave.setDoctor(drRao);
        approvedLeave.setStartDate(approvedLeaveStart);
        approvedLeave.setEndDate(approvedLeaveStart.plusDays(1));
        approvedLeave.setTotalDays(2);
        approvedLeave.setLeaveType(LeaveType.ANNUAL);
        approvedLeave.setReason("Cardiology conference attendance");
        approvedLeave.setStatus(LeaveStatus.APPROVED);
        approvedLeave.setAdminComment("Approved. Dr. Sharma covering Cardiology OPD.");
        approvedLeave.setReviewedBy(admin);
        approvedLeave.setReviewedAt(LocalDateTime.now().minusDays(28));
        leaveRequestRepository.save(approvedLeave);

        LeaveRequest pendingLeave1 = new LeaveRequest();
        pendingLeave1.setDoctor(drSharma);
        pendingLeave1.setStartDate(next1);
        pendingLeave1.setEndDate(next1.plusDays(1));
        pendingLeave1.setTotalDays(2);
        pendingLeave1.setLeaveType(LeaveType.CASUAL);
        pendingLeave1.setReason("Family medical travel out of town");
        pendingLeave1.setStatus(LeaveStatus.PENDING);
        leaveRequestRepository.save(pendingLeave1);

        LeaveRequest pendingLeave2 = new LeaveRequest();
        pendingLeave2.setDoctor(drPatel);
        pendingLeave2.setStartDate(nextWeekday(today.plusDays(8)));
        pendingLeave2.setEndDate(nextWeekday(today.plusDays(8)));
        pendingLeave2.setTotalDays(1);
        pendingLeave2.setLeaveType(LeaveType.SICK);
        pendingLeave2.setReason("Scheduled dental procedure and recovery");
        pendingLeave2.setStatus(LeaveStatus.PENDING);
        leaveRequestRepository.save(pendingLeave2);
    }

    private User createUser(String email, String rawPassword, String fullName, Role role,
                            String phone, LocalDate dob, String gender, String bloodGroup, String address) {
        User u = new User();
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(rawPassword));
        u.setFullName(fullName);
        u.setRole(role);
        u.setPhone(phone);
        u.setDateOfBirth(dob);
        u.setGender(gender);
        u.setBloodGroup(bloodGroup);
        u.setAddress(address);
        u.setActive(true);
        return userRepository.save(u);
    }

    private Department createDept(String name, String desc, String icon, String floor) {
        Department d = new Department();
        d.setName(name);
        d.setDescription(desc);
        d.setIcon(icon);
        d.setFloor(floor);
        return departmentRepository.save(d);
    }

    private Treatment createTreatment(Department dept, String name, String desc, String cost, int duration) {
        Treatment t = new Treatment();
        t.setDepartment(dept);
        t.setName(name);
        t.setDescription(desc);
        t.setBaseCost(new BigDecimal(cost));
        t.setDurationMinutes(duration);
        return treatmentRepository.save(t);
    }

    private Doctor createDoctor(String email, String password, String fullName, String phone,
                                Department dept, String spec, String qual, int exp, String fee,
                                String bio, String room, double rating, int annualLimit, int monthlyLimit) {
        User user = createUser(email, password, fullName, Role.DOCTOR, phone, null, null, null, "MedNexus Medical Center");
        Doctor d = new Doctor();
        d.setUser(user);
        d.setDepartment(dept);
        d.setSpecialization(spec);
        d.setQualification(qual);
        d.setExperienceYears(exp);
        d.setConsultationFee(new BigDecimal(fee));
        d.setBio(bio);
        d.setRoomNumber(room);
        d.setRating(rating);
        d.setAnnualLeaveLimit(annualLimit);
        d.setMonthlyLeaveLimit(monthlyLimit);
        d.setAvailable(true);
        d = doctorRepository.save(d);
        doctorService.createDefaultSchedules(d);
        return d;
    }

    private Appointment seedAppointment(User patient, Doctor doctor, Treatment treatment,
                                        LocalDate date, LocalTime start, AppointmentStatus status,
                                        String reason, BigDecimal fee, PaymentStatus payStatus, String method) {
        Appointment a = new Appointment();
        a.setPatient(patient);
        a.setDoctor(doctor);
        a.setTreatment(treatment);
        a.setAppointmentDate(date);
        a.setStartTime(start);
        a.setEndTime(start.plusMinutes(30));
        a.setStatus(status);
        a.setReason(reason);
        a.setFee(fee);
        a = appointmentRepository.save(a);

        Payment p = new Payment();
        p.setAppointment(a);
        p.setPatient(patient);
        p.setAmount(fee);
        p.setStatus(payStatus);
        if (payStatus == PaymentStatus.PAID) {
            p.setPaymentMethod(method);
            p.setTransactionRef("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            p.setPaidAt(date.atTime(start).minusHours(1));
        }
        paymentRepository.save(p);
        return a;
    }

    private void seedPrescription(Appointment appt, String diagnosis, List<MedicationItem> meds,
                                  String notes, LocalDate followUp) {
        Prescription rx = new Prescription();
        rx.setAppointment(appt);
        rx.setDoctor(appt.getDoctor());
        rx.setPatient(appt.getPatient());
        rx.setDiagnosis(diagnosis);
        rx.setMedicationsJson(mapper.serializeMedications(meds));
        rx.setClinicalNotes(notes);
        rx.setFollowUpDate(followUp);
        rx.setIssuedAt(appt.getAppointmentDate().atTime(appt.getEndTime()));
        prescriptionRepository.save(rx);
    }

    private LocalDate nextWeekday(LocalDate d) {
        while (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) {
            d = d.plusDays(1);
        }
        return d;
    }

    private LocalDate previousWeekday(LocalDate d) {
        while (d.getDayOfWeek() == DayOfWeek.SATURDAY || d.getDayOfWeek() == DayOfWeek.SUNDAY) {
            d = d.minusDays(1);
        }
        return d;
    }
}
