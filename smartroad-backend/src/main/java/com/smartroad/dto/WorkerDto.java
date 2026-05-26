package com.smartroad.dto;

import lombok.*;

/**
 * Worker DTO with task statistics for worker management views.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerDto {
    private Integer userId;
    private String name;
    private String phone;
    private String wardName;
    private long activeTasks;
    private long completedTasks;
    private double avgDays;
    private String status;
}
