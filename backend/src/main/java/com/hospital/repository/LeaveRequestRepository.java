package com.hospital.repository;

import com.hospital.model.LeaveRequest;
import com.hospital.model.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByDoctorIdOrderByCreatedAtDesc(Long doctorId);
    List<LeaveRequest> findAllByOrderByCreatedAtDesc();
    List<LeaveRequest> findByStatusOrderByCreatedAtAsc(LeaveStatus status);
    List<LeaveRequest> findByDoctorIdAndStatus(Long doctorId, LeaveStatus status);

    @Query("SELECT l FROM LeaveRequest l WHERE l.doctor.id = :doctorId " +
           "AND l.status = :status " +
           "AND l.startDate <= :date AND l.endDate >= :date")
    List<LeaveRequest> findActiveLeavesForDoctorOnDate(
            @Param("doctorId") Long doctorId,
            @Param("status") LeaveStatus status,
            @Param("date") LocalDate date);

    @Query("SELECT l FROM LeaveRequest l WHERE l.doctor.id = :doctorId " +
           "AND l.status IN :statuses " +
           "AND l.startDate <= :endDate AND l.endDate >= :startDate")
    List<LeaveRequest> findOverlappingLeavesForDoctor(
            @Param("doctorId") Long doctorId,
            @Param("statuses") List<LeaveStatus> statuses,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT l FROM LeaveRequest l WHERE l.doctor.department.id = :departmentId " +
           "AND l.doctor.id <> :excludeDoctorId " +
           "AND l.status = 'APPROVED' " +
           "AND l.startDate <= :endDate AND l.endDate >= :startDate")
    List<LeaveRequest> findOverlappingDepartmentLeaves(
            @Param("departmentId") Long departmentId,
            @Param("excludeDoctorId") Long excludeDoctorId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
