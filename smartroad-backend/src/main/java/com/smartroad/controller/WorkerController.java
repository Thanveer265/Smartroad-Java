package com.smartroad.controller;

import com.smartroad.dto.WorkerDto;
import com.smartroad.model.Report;
import com.smartroad.model.User;
import com.smartroad.model.enums.ReportStatus;
import com.smartroad.model.enums.Role;
import com.smartroad.repository.ReportRepository;
import com.smartroad.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/workers")
public class WorkerController {

    private final UserRepository userRepository;
    private final ReportRepository reportRepository;

    public WorkerController(UserRepository userRepository, ReportRepository reportRepository) {
        this.userRepository = userRepository;
        this.reportRepository = reportRepository;
    }

    @GetMapping
    public ResponseEntity<List<WorkerDto>> getWorkers() {
        List<User> workers = userRepository.findByRole(Role.WORKER);
        List<WorkerDto> dtos = new ArrayList<>();

        for (User w : workers) {
            List<Report> assignedTasks = reportRepository.findByAssignedWorkerUserId(w.getUserId());
            
            long active = assignedTasks.stream()
                    .filter(t -> t.getStatus() != ReportStatus.REPAIRED && t.getStatus() != ReportStatus.CLOSED)
                    .count();
            
            long completed = assignedTasks.stream()
                    .filter(t -> t.getStatus() == ReportStatus.REPAIRED || t.getStatus() == ReportStatus.CLOSED)
                    .count();

            // Calculate average days to complete
            double totalDays = 0;
            int countCompleted = 0;
            for (Report r : assignedTasks) {
                if (r.getRepairedAt() != null) {
                    Duration duration = Duration.between(r.getCreatedAt(), r.getRepairedAt());
                    totalDays += (double) duration.getSeconds() / (24 * 3600);
                    countCompleted++;
                }
            }
            double avgDays = countCompleted > 0 ? (totalDays / countCompleted) : 0.0;
            avgDays = Math.round(avgDays * 10.0) / 10.0; // round to 1 decimal place

            String status = active > 0 ? "Active" : "Idle";

            dtos.add(WorkerDto.builder()
                    .userId(w.getUserId())
                    .name(w.getName())
                    .phone(w.getMobile())
                    .wardName(w.getWard() != null ? w.getWard().getWardName() : "N/A")
                    .activeTasks(active)
                    .completedTasks(completed)
                    .avgDays(avgDays)
                    .status(status)
                    .build());
        }

        return ResponseEntity.ok(dtos);
    }
}
