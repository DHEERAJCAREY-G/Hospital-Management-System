package com.hospital.dto;

import com.hospital.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public class AuthDtos {

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record RegisterRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, message = "Password must be at least 6 characters") String password,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address,
            String bloodGroup
    ) {}

    public record UserSummary(
            Long id,
            String email,
            String fullName,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address,
            String bloodGroup,
            Role role,
            Long doctorId,
            String departmentName
    ) {}

    public record AuthResponse(
            String token,
            UserSummary user
    ) {}
}
