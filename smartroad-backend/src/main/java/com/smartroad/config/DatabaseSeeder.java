package com.smartroad.config;

import com.smartroad.model.*;
import com.smartroad.model.enums.*;
import com.smartroad.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
@Slf4j
public class DatabaseSeeder implements CommandLineRunner {

    private final WardRepository wardRepository;
    private final UserRepository userRepository;
    private final ReportRepository reportRepository;
    private final RewardRepository rewardRepository;
    private final ComplaintRepository complaintRepository;
    private final PasswordEncoder passwordEncoder;
    private final RiskZoneRepository riskZoneRepository;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    public DatabaseSeeder(WardRepository wardRepository,
                          UserRepository userRepository,
                          ReportRepository reportRepository,
                          RewardRepository rewardRepository,
                          ComplaintRepository complaintRepository,
                          PasswordEncoder passwordEncoder,
                          RiskZoneRepository riskZoneRepository) {
        this.wardRepository = wardRepository;
        this.userRepository = userRepository;
        this.reportRepository = reportRepository;
        this.rewardRepository = rewardRepository;
        this.complaintRepository = complaintRepository;
        this.passwordEncoder = passwordEncoder;
        this.riskZoneRepository = riskZoneRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        log.info("Checking database seeding requirements...");
        
        if (wardRepository.count() == 0) {
            log.info("Database is empty. Initiating system data seeding...");
            createDirectories();
            generateMockImages();
            
            // 1. Seed Wards
            List<Ward> Wards = new ArrayList<>();
            Wards.add(wardRepository.save(Ward.builder().wardName("Ward 1 (A-Ward)").city("Mumbai").adminEmail("ward1.mumbai@smartroad.gov.in").adminPhone("9898980001").build()));
            Wards.add(wardRepository.save(Ward.builder().wardName("Ward 2 (B-Ward)").city("Mumbai").adminEmail("ward2.mumbai@smartroad.gov.in").adminPhone("9898980002").build()));
            Wards.add(wardRepository.save(Ward.builder().wardName("Ward 3 (C-Ward)").city("Mumbai").adminEmail("ward3.mumbai@smartroad.gov.in").adminPhone("9898980003").build()));
            Wards.add(wardRepository.save(Ward.builder().wardName("Ward 4 (D-Ward)").city("Mumbai").adminEmail("ward4.mumbai@smartroad.gov.in").adminPhone("9898980004").build()));
            Wards.add(wardRepository.save(Ward.builder().wardName("Ward 5 (H-West)").city("Mumbai").adminEmail("ward5.mumbai@smartroad.gov.in").adminPhone("9898980005").build()));
            Wards.add(wardRepository.save(Ward.builder().wardName("Ward 6 (K-West)").city("Mumbai").adminEmail("ward6.mumbai@smartroad.gov.in").adminPhone("9898980006").build()));
            log.info("Seeded 6 municipal wards.");

            // 2. Seed Users
            // Admin
            User admin = userRepository.save(User.builder()
                    .name("SmartRoad Admin")
                    .mobile("9876543210")
                    .email("admin@smartroad.gov.in")
                    .passwordHash(passwordEncoder.encode("password"))
                    .role(Role.ADMIN)
                    .points(0)
                    .isActive(true)
                    .build());

            // Field Workers
            User worker1 = userRepository.save(User.builder()
                    .name("John Worker")
                    .mobile("9999988888")
                    .email("john.worker@smartroad.gov.in")
                    .passwordHash(passwordEncoder.encode("password"))
                    .role(Role.WORKER)
                    .ward(Wards.get(0))
                    .points(150)
                    .isActive(true)
                    .build());

            User worker2 = userRepository.save(User.builder()
                    .name("Sarah Worker")
                    .mobile("9999977777")
                    .email("sarah.worker@smartroad.gov.in")
                    .passwordHash(passwordEncoder.encode("password"))
                    .role(Role.WORKER)
                    .ward(Wards.get(4)) // Ward 5
                    .points(250)
                    .isActive(true)
                    .build());

            // Citizens
            User citizen1 = userRepository.save(User.builder()
                    .name("Alice Citizen")
                    .mobile("8888888888")
                    .email("alice.citizen@gmail.com")
                    .passwordHash(passwordEncoder.encode("password"))
                    .role(Role.CITIZEN)
                    .points(120)
                    .isActive(true)
                    .build());

            User citizen2 = userRepository.save(User.builder()
                    .name("Bob Citizen")
                    .mobile("7777777777")
                    .email("bob.citizen@gmail.com")
                    .passwordHash(passwordEncoder.encode("password"))
                    .role(Role.CITIZEN)
                    .points(60)
                    .isActive(true)
                    .build());
            
            log.info("Seeded system users: 1 Admin, 2 Workers, 2 Citizens.");

            // 3. Seed Reports
            LocalDateTime now = LocalDateTime.now();

            // Report 1: Critical (Closed/Repaired)
            Report r1 = reportRepository.save(Report.builder()
                    .citizen(citizen1)
                    .imagePath("/uploads/reports/pothole_critical_1.jpg")
                    .afterImagePath("/uploads/reports/pothole_repaired_1.jpg")
                    .latitude(19.0628)
                    .longitude(72.8462)
                    .streetName("Hill Road, Bandra West")
                    .ward(Wards.get(4))
                    .severity(Severity.CRITICAL)
                    .severityScore(87)
                    .status(ReportStatus.REPAIRED)
                    .assignedWorker(worker2)
                    .description("Very deep pothole near the Bandstand intersection. High risk of accidents.")
                    .inputMethod(InputMethod.CAPTURE)
                    .createdAt(now.minusDays(10))
                    .repairedAt(now.minusDays(8))
                    .build());

            rewardRepository.save(Reward.builder().user(citizen1).pointsEarned(30).reason("Reported CRITICAL pothole").report(r1).earnedAt(now.minusDays(10)).build());
            rewardRepository.save(Reward.builder().user(worker2).pointsEarned(50).reason("Repaired pothole").report(r1).earnedAt(now.minusDays(8)).build());

            // Report 2: Moderate (Assigned)
            Report r2 = reportRepository.save(Report.builder()
                    .citizen(citizen1)
                    .imagePath("/uploads/reports/pothole_moderate_1.jpg")
                    .latitude(19.0596)
                    .longitude(72.8295)
                    .streetName("Carter Road, Bandra")
                    .ward(Wards.get(4))
                    .severity(Severity.MODERATE)
                    .severityScore(52)
                    .status(ReportStatus.ASSIGNED)
                    .assignedWorker(worker2)
                    .description("Large pothole near the walking track on Carter Road.")
                    .inputMethod(InputMethod.CAPTURE)
                    .createdAt(now.minusDays(5))
                    .build());
            rewardRepository.save(Reward.builder().user(citizen1).pointsEarned(20).reason("Reported MODERATE pothole").report(r2).earnedAt(now.minusDays(5)).build());

            // Report 3: Minor (Reported)
            Report r3 = reportRepository.save(Report.builder()
                    .citizen(citizen2)
                    .imagePath("/uploads/reports/pothole_minor_1.jpg")
                    .latitude(19.0178)
                    .longitude(72.8478)
                    .streetName("Sena Bhavan Marg, Dadar")
                    .ward(Wards.get(0))
                    .severity(Severity.MINOR)
                    .severityScore(24)
                    .status(ReportStatus.REPORTED)
                    .description("Small crack opening up near the traffic signal.")
                    .inputMethod(InputMethod.SCAN)
                    .createdAt(now.minusDays(3))
                    .build());
            rewardRepository.save(Reward.builder().user(citizen2).pointsEarned(10).reason("Reported MINOR pothole").report(r3).earnedAt(now.minusDays(3)).build());

            // Report 4: Critical (Reported)
            Report r4 = reportRepository.save(Report.builder()
                    .citizen(citizen2)
                    .imagePath("/uploads/reports/pothole_critical_2.jpg")
                    .latitude(19.1176)
                    .longitude(72.8621)
                    .streetName("Metro Station Exit 2 Road, Andheri East")
                    .ward(Wards.get(5))
                    .severity(Severity.CRITICAL)
                    .severityScore(94)
                    .status(ReportStatus.REPORTED)
                    .description("Craters formed directly at the highway entry point. Causes major congestion.")
                    .inputMethod(InputMethod.CAPTURE)
                    .createdAt(now.minusDays(2))
                    .build());
            rewardRepository.save(Reward.builder().user(citizen2).pointsEarned(30).reason("Reported CRITICAL pothole").report(r4).earnedAt(now.minusDays(2)).build());

            // Add a formal complaint for Report 4 since it's Critical
            Complaint comp1 = complaintRepository.save(Complaint.builder()
                    .report(r4)
                    .sentToEmail(Wards.get(5).getAdminEmail())
                    .pdfPath("/uploads/complaints/complaint_mock_" + r4.getReportId() + ".pdf")
                    .deliveryStatus(DeliveryStatus.SENT)
                    .sentAt(now.minusDays(2))
                    .build());

            // Report 5: Moderate (Reported)
            Report r5 = reportRepository.save(Report.builder()
                    .citizen(citizen1)
                    .imagePath("/uploads/reports/pothole_moderate_2.jpg")
                    .latitude(19.0415)
                    .longitude(72.8256)
                    .streetName("Linking Road, Bandra West")
                    .ward(Wards.get(4))
                    .severity(Severity.MODERATE)
                    .severityScore(46)
                    .status(ReportStatus.REPORTED)
                    .description("Pothole on the left lane near Shoppers Stop.")
                    .inputMethod(InputMethod.CAPTURE)
                    .createdAt(now.minusHours(4))
                    .build());
            rewardRepository.save(Reward.builder().user(citizen1).pointsEarned(20).reason("Reported MODERATE pothole").report(r5).earnedAt(now.minusHours(4)).build());

            // Report 6: Minor (Repaired/Closed)
            Report r6 = reportRepository.save(Report.builder()
                    .citizen(citizen1)
                    .imagePath("/uploads/reports/pothole_minor_2.jpg")
                    .afterImagePath("/uploads/reports/pothole_repaired_2.jpg")
                    .latitude(19.0760)
                    .longitude(72.8777)
                    .streetName("CST Road, Kalina")
                    .ward(Wards.get(0))
                    .severity(Severity.MINOR)
                    .severityScore(15)
                    .status(ReportStatus.CLOSED)
                    .assignedWorker(worker1)
                    .description("Small crack repaired by paving stone blocks.")
                    .inputMethod(InputMethod.CAPTURE)
                    .createdAt(now.minusDays(14))
                    .repairedAt(now.minusDays(12))
                    .build());
            rewardRepository.save(Reward.builder().user(citizen1).pointsEarned(10).reason("Reported MINOR pothole").report(r6).earnedAt(now.minusDays(14)).build());
            rewardRepository.save(Reward.builder().user(worker1).pointsEarned(50).reason("Completed repair work").report(r6).earnedAt(now.minusDays(12)).build());

            log.info("Seeded 6 initial road incident reports with historical logs.");

            // 4. Seed Risk Zones
            if (riskZoneRepository.count() == 0) {
                riskZoneRepository.save(RiskZone.builder()
                        .streetName("Linking Road, Bandra West")
                        .ward(Wards.get(4))
                        .latitude(19.0585)
                        .longitude(72.8300)
                        .confidenceScore(78)
                        .reason("High traffic volume coupled with poor drainage and forecast heavy precipitation.")
                        .predictedPotholes(3)
                        .build());

                riskZoneRepository.save(RiskZone.builder()
                        .streetName("CST Road, Kalina")
                        .ward(Wards.get(0))
                        .latitude(19.0770)
                        .longitude(72.8760)
                        .confidenceScore(85)
                        .reason("Heavy logistics transit, aging pavement binders, and subbase stability deterioration.")
                        .predictedPotholes(5)
                        .build());

                riskZoneRepository.save(RiskZone.builder()
                        .streetName("Carter Road, Bandra")
                        .ward(Wards.get(4))
                        .latitude(19.0605)
                        .longitude(72.8220)
                        .confidenceScore(64)
                        .reason("Salt spray moisture infiltration and minor cracking in high-wear surface segments.")
                        .predictedPotholes(2)
                        .build());

                log.info("Seeded 3 AI Risk Zone Predictions.");
            }
        }
    }

    private void createDirectories() {
        File reportsFolder = new File(uploadDir + "/reports");
        File detectionsFolder = new File(uploadDir + "/detections");
        File complaintsFolder = new File(uploadDir + "/complaints");

        if (!reportsFolder.exists()) reportsFolder.mkdirs();
        if (!detectionsFolder.exists()) detectionsFolder.mkdirs();
        if (!complaintsFolder.exists()) complaintsFolder.mkdirs();
    }

    private void generateMockImages() {
        String[] mockFilenames = {
                "pothole_critical_1.jpg",
                "pothole_repaired_1.jpg",
                "pothole_moderate_1.jpg",
                "pothole_minor_1.jpg",
                "pothole_critical_2.jpg",
                "pothole_moderate_2.jpg",
                "pothole_minor_2.jpg",
                "pothole_repaired_2.jpg"
        };

        for (String fname : mockFilenames) {
            File f = new File(uploadDir + "/reports", fname);
            if (!f.exists()) {
                try {
                    BufferedImage img = new BufferedImage(400, 300, BufferedImage.TYPE_INT_RGB);
                    Graphics2D g = img.createGraphics();
                    
                    // Background
                    g.setColor(Color.DARK_GRAY);
                    g.fillRect(0, 0, 400, 300);
                    
                    // Road lines
                    g.setColor(Color.YELLOW);
                    g.fillRect(0, 140, 400, 10);

                    // Pothole circle
                    if (fname.contains("repaired")) {
                        g.setColor(Color.GRAY);
                        g.fillOval(100, 160, 200, 80);
                        g.setColor(Color.BLACK);
                        g.setFont(new Font("Arial", Font.BOLD, 20));
                        g.drawString("REPAIRED ROADWAY", 100, 120);
                    } else {
                        g.setColor(new Color(40, 25, 15));
                        g.fillOval(100, 160, 200, 80);
                        g.setColor(Color.RED);
                        g.setFont(new Font("Arial", Font.BOLD, 20));
                        g.drawString(fname.toUpperCase().replace(".JPG", "").replace("_", " "), 60, 120);
                    }
                    g.dispose();
                    ImageIO.write(img, "jpg", f);
                } catch (IOException e) {
                    log.error("Failed to generate mock seeder image {}: {}", fname, e.getMessage());
                }
            }
        }
    }
}
