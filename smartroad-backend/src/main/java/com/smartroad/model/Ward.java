package com.smartroad.model;

import jakarta.persistence.*;
import lombok.*;

/**
 * Ward entity representing a municipal ward/zone.
 * Each ward has an admin contact for complaint routing.
 */
@Entity
@Table(name = "wards")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Ward {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer wardId;

    @Column(nullable = false)
    private String wardName;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String adminEmail;

    private String adminPhone;
}
