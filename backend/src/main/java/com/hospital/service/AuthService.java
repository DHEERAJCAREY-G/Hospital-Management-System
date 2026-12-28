package com.hospital.service;

import com.hospital.config.JwtService;
import com.hospital.dto.AuthDtos.*;
import com.hospital.exception.ApiException;
import com.hospital.model.Doctor;
import com.hospital.model.Role;
import com.hospital.model.User;
import com.hospital.repository.DoctorRepository;
import com.hospital.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final DtoMapper mapper;

    public AuthService(
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            DtoMapper mapper) {
        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mapper = mapper;
    }

    @Transactional
    public AuthResponse registerPatient(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw ApiException.conflict("An account with this email already exists");
        }

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setPhone(req.phone());
        user.setDateOfBirth(req.dateOfBirth());
        user.setGender(req.gender());
        user.setAddress(req.address());
        user.setBloodGroup(req.bloodGroup());
        user.setRole(Role.PATIENT);
        user.setActive(true);

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, mapper.toUserSummary(saved, null));
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));

        if (!user.isActive()) {
            throw ApiException.forbidden("Your account has been deactivated. Contact the hospital administrator.");
        }

        if (!passwordEncoder.matches(req.password(), user.getPassword())) {
            throw ApiException.unauthorized("Invalid email or password");
        }

        Doctor doctor = user.getRole() == Role.DOCTOR
                ? doctorRepository.findByUserId(user.getId()).orElse(null)
                : null;

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, mapper.toUserSummary(user, doctor));
    }

    public UserSummary getCurrentUser(User user) {
        Doctor doctor = user.getRole() == Role.DOCTOR
                ? doctorRepository.findByUserId(user.getId()).orElse(null)
                : null;
        return mapper.toUserSummary(user, doctor);
    }
}
