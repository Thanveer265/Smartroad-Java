<p align="center">
  <img src="https://img.shields.io/badge/SmartRoad-AI%20Powered-8CB066?style=for-the-badge&logo=road&logoColor=white" alt="SmartRoad Badge"/>
  <img src="https://img.shields.io/badge/Spring%20Boot-3.4.1-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot"/>
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"/>
  <img src="https://img.shields.io/badge/YOLOv8-ONNX-FF6F00?style=for-the-badge&logo=pytorch&logoColor=white" alt="YOLOv8"/>
  <img src="https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 17"/>
</p>

<h1 align="center">🛣️ SmartRoad — AI-Powered Civic Infrastructure Platform</h1>

<p align="center">
  <strong>Intelligent Pothole Detection • Road Health Monitoring • Predictive Analytics • Municipal Management</strong>
</p>

<p align="center">
  A full-stack enterprise-grade smart-city platform that uses computer vision and deep learning to detect potholes in real-time, track road health across municipal wards, coordinate field worker repairs, and provide predictive risk analytics for proactive infrastructure maintenance.
</p>

---

## 📋 Table of Contents

- [Features](#-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation & Setup](#-installation--setup)
- [Running the Application](#-running-the-application)
- [API Documentation](#-api-documentation)
- [AI Model Details](#-ai-model-details)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

### 🔍 AI-Powered Detection
- **YOLOv8 Object Detection** — Trained ONNX model for real-time pothole identification
- **Automated Severity Classification** — AI assigns MINOR / MODERATE / CRITICAL severity based on contour analysis, edge density, and bounding box area
- **Annotated Image Output** — Detection results include bounding boxes, confidence scores, and annotated frame output
- **Duplicate Clustering** — GPS-based spatial clustering prevents duplicate reports within configurable radius

### 🏛️ Three-Tier Dashboard System

| Dashboard | Target User | Key Features |
|-----------|-------------|--------------|
| **Admin Dashboard** | Municipal Officers | Real-time incident map, metrics, worker management, complaint routing, analytics |
| **Citizen Portal** | General Public | Report submission, live scan mode, gamification (XP + badges), leaderboard |
| **Field Worker App** | Repair Crews | Task queue, before/after photo verification, repair status updates |

### 📊 Analytics & Intelligence
- **Ward-Level Analytics** — Severity distribution, repair rates, and trends per municipal ward
- **Road Health Scoring** — Automated health scores for road segments based on active pothole density
- **Predictive Risk Zones** — AI-predicted high-risk areas based on traffic, drainage, and pavement analysis
- **Time-Series Trends** — Monthly incident trends with comparative period analysis

### ⚡ Real-Time Features
- **WebSocket Live Feed** — Instant updates when new incidents are reported or status changes
- **Live Scan Mode** — Camera-based continuous road scanning with automatic report submission
- **GPS Auto-Location** — Automatic coordinate capture for precise incident mapping

### 🎮 Gamification Engine
- **XP Reward System** — Citizens earn points for reporting (10 Minor / 20 Moderate / 30 Critical)
- **Achievement Badges** — Road Watcher, Hazard Spotter, Civic Helper, Community Hero
- **Leaderboard** — City-wide ranking system to encourage civic participation

### 📧 Complaint Automation
- **Auto-Generated PDF Complaints** — Critical incidents trigger formal complaint PDFs
- **Ward Admin Routing** — Complaints automatically routed to the correct ward administrator
- **Delivery Tracking** — SENT / DELIVERED / FAILED status tracking for each complaint

---

## 🏗️ System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    SMARTROAD PLATFORM                      │
├──────────────────────────────────────────────────────────┤
│                                                            │
│  ┌─────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │   Citizen    │    │    Admin     │    │ Field Worker  │  │
│  │  Dashboard   │    │  Dashboard   │    │     App       │  │
│  │  (React)     │    │  (React)     │    │   (React)     │  │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘  │
│         │                    │                    │          │
│         └────────────┬───────┴───────────┬───────┘          │
│                      │                   │                   │
│              ┌───────▼───────┐   ┌───────▼────────┐         │
│              │  Vite Proxy   │   │   WebSocket    │         │
│              │  (Port 3000)  │   │   (STOMP/WS)   │         │
│              └───────┬───────┘   └───────┬────────┘         │
│                      │                   │                   │
│              ┌───────▼───────────────────▼────────┐         │
│              │     Spring Boot Backend             │         │
│              │     (Port 8080)                     │         │
│              │                                     │         │
│              │  ┌─────────┐ ┌──────────┐ ┌──────┐ │         │
│              │  │ REST API│ │ Security │ │ JWT  │ │         │
│              │  │ Layer   │ │ (CORS)   │ │ Auth │ │         │
│              │  └─────────┘ └──────────┘ └──────┘ │         │
│              │  ┌─────────┐ ┌──────────┐ ┌──────┐ │         │
│              │  │Services │ │Schedulers│ │ PDF  │ │         │
│              │  │ Layer   │ │ (Cron)   │ │ Gen  │ │         │
│              │  └─────────┘ └──────────┘ └──────┘ │         │
│              └───────┬──────────────┬─────────────┘         │
│                      │              │                        │
│              ┌───────▼──────┐ ┌─────▼───────────┐           │
│              │   H2 / SQL   │ │  Python AI API  │           │
│              │   Database   │ │  (Flask + ONNX)  │           │
│              └──────────────┘ └─────────────────┘           │
│                                       │                      │
│                              ┌────────▼────────┐            │
│                              │  YOLOv8 ONNX    │            │
│                              │  Trained Model   │            │
│                              └─────────────────┘            │
└──────────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **Java 17** | Core language |
| **Spring Boot 3.4.1** | Application framework |
| **Spring Security + JWT** | Authentication & authorization |
| **Spring WebSocket (STOMP)** | Real-time communication |
| **Spring Data JPA + Hibernate** | ORM & database access |
| **H2 Database** | Embedded SQL database (dev) |
| **OpenPDF** | PDF complaint generation |
| **JavaCV + ONNX Runtime** | AI model inference bridge |
| **Lombok** | Boilerplate reduction |

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 18** | UI framework |
| **Vite 5** | Build tool & dev server |
| **React Router v6** | Client-side routing |
| **Framer Motion** | Animations & transitions |
| **Leaflet + React-Leaflet** | Interactive maps |
| **Recharts** | Data visualization charts |
| **Axios** | HTTP client |
| **Lucide React** | Icon library |
| **date-fns** | Date formatting |

### AI / ML Pipeline
| Technology | Purpose |
|------------|---------|
| **YOLOv8 (Ultralytics)** | Object detection model |
| **ONNX Runtime** | Cross-platform model inference |
| **OpenCV** | Image processing & annotation |
| **Flask** | Python inference API server |
| **NumPy** | Numerical computation |

---

## 📁 Project Structure

```
Smartroad-Java/
│
├── smartroad-backend/              # Spring Boot Backend
│   ├── src/main/java/com/smartroad/
│   │   ├── config/                 # Security, CORS, WebSocket, DB Seeder
│   │   ├── controller/             # REST API endpoints
│   │   │   ├── AuthController      # Login, Register, Token validation
│   │   │   ├── ReportController    # CRUD for pothole reports
│   │   │   ├── DashboardController # Summary metrics & recent feed
│   │   │   ├── AnalyticsController # Charts, trends, ward analytics
│   │   │   ├── WorkerController    # Field worker management
│   │   │   ├── WardController      # Municipal ward data
│   │   │   ├── ComplaintController  # Formal complaint tracking
│   │   │   └── MapController       # Geographic data endpoints
│   │   ├── model/                  # JPA Entities (Report, User, Ward, etc.)
│   │   ├── dto/                    # Data Transfer Objects
│   │   ├── repository/             # Spring Data JPA repositories
│   │   ├── service/                # Business logic layer
│   │   ├── security/               # JWT filter & token utilities
│   │   ├── scheduler/              # Cron jobs (Road Health recalc)
│   │   ├── exception/              # Global exception handling
│   │   └── util/                   # Utility classes
│   ├── src/main/resources/
│   │   └── application.properties  # App configuration
│   └── pom.xml                     # Maven dependencies
│
├── smartroad-frontend/             # React + Vite Frontend
│   ├── src/
│   │   ├── components/             # Reusable UI components
│   │   │   ├── common/             # GlassCard, MetricCard, SeverityBadge, etc.
│   │   │   └── layout/             # Sidebar, PageWrapper, TopBar
│   │   ├── pages/                  # Application pages
│   │   │   ├── Dashboard.jsx       # Admin + Citizen dual dashboard
│   │   │   ├── Reports.jsx         # Incident registry with filters
│   │   │   ├── ReportDetails.jsx   # Single report view + actions
│   │   │   ├── SubmitReport.jsx    # New incident submission + AI preview
│   │   │   ├── Analytics.jsx       # Charts & ward analytics
│   │   │   ├── LiveMap.jsx         # Full-screen geographic plotter
│   │   │   ├── RoadHealth.jsx      # Road segment health scores
│   │   │   ├── RiskZones.jsx       # AI-predicted risk zones
│   │   │   ├── Workers.jsx         # Field worker management
│   │   │   ├── FieldWorker.jsx     # Worker task queue
│   │   │   ├── Complaints.jsx      # Complaint tracking
│   │   │   ├── Settings.jsx        # Platform settings
│   │   │   ├── Login.jsx           # Authentication
│   │   │   └── Register.jsx        # User registration
│   │   ├── services/               # API clients & WebSocket
│   │   ├── context/                # React Context (Auth)
│   │   └── styles/                 # CSS design system
│   ├── vite.config.js              # Vite config with proxy
│   └── package.json
│
├── production/                     # AI Inference Engine
│   ├── model/
│   │   └── best.onnx               # Trained YOLOv8 ONNX model
│   ├── api/
│   │   └── server.py               # Flask inference API server
│   └── java_client/
│       └── AIClient.java           # Java HTTP client for AI API
│
├── ai/                             # AI Training & Utilities
│   ├── inference.py                # ONNX inference pipeline
│   ├── classical_detector.py       # OpenCV classical detection
│   ├── duplicate_clustering.py     # GPS-based duplicate filtering
│   ├── repair_verifier.py          # Before/after repair verification
│   ├── prep_data.py                # Dataset preparation scripts
│   ├── export_model.py             # PyTorch → ONNX export
│   └── train_yolo_colab.ipynb      # Training notebook (Google Colab)
│
├── smartroad_models/               # Trained Model Weights
│   ├── best.onnx                   # Production ONNX model (~12MB)
│   ├── best.pt                     # PyTorch best checkpoint
│   └── last.pt                     # PyTorch last checkpoint
│
├── .gitignore
└── README.md
```

---

## 📋 Prerequisites

Before running SmartRoad, ensure you have the following installed:

| Tool | Version | Download |
|------|---------|----------|
| **Java JDK** | 17+ | [Download](https://adoptium.net/) |
| **Node.js** | 18+ | [Download](https://nodejs.org/) |
| **Python** | 3.9+ | [Download](https://python.org/) |
| **Maven** | 3.8+ | [Download](https://maven.apache.org/) (or use bundled) |
| **Git** | Latest | [Download](https://git-scm.com/) |

---

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Thanveer265/Smartroad-Java.git
cd Smartroad-Java
```

### 2. Backend Setup (Spring Boot)

```bash
cd smartroad-backend

# Build the project
mvn clean install -DskipTests

# Or use the bundled Maven:
# ../apache-maven-3.9.6/bin/mvn clean install -DskipTests
```

The backend uses an embedded **H2 database** — no external database setup required. The database is auto-seeded with sample data on first run.

### 3. Frontend Setup (React + Vite)

```bash
cd smartroad-frontend

# Install dependencies
npm install
```

### 4. AI Inference Server Setup (Python)

```bash
# Install Python dependencies
pip install flask flask-cors onnxruntime opencv-python numpy ultralytics

# Download/copy the ONNX model to production/model/
# The model file (best.onnx) should be placed at: production/model/best.onnx
```

> **Note:** The trained model files (`.onnx`, `.pt`) are excluded from the repository due to size constraints. Contact the maintainer or train your own model using the provided `ai/train_yolo_colab.ipynb` notebook.

---

## ▶️ Running the Application

### Start All Services

Open **three terminal windows** and run:

**Terminal 1 — Backend (Spring Boot):**
```bash
cd smartroad-backend
mvn spring-boot:run
# Server starts at http://localhost:8080
```

**Terminal 2 — Frontend (React):**
```bash
cd smartroad-frontend
npm run dev
# App starts at http://localhost:3000
```

**Terminal 3 — AI Inference API (Optional):**
```bash
cd production/api
python server.py
# AI API starts at http://localhost:5000
```

### Access the Application

| Service | URL |
|---------|-----|
| **Web Dashboard** | [http://localhost:3000](http://localhost:3000) |
| **Backend API** | [http://localhost:8080/api](http://localhost:8080/api) |
| **AI Inference API** | [http://localhost:5000](http://localhost:5000) |
| **H2 Database Console** | [http://localhost:8080/h2-console](http://localhost:8080/h2-console) |

### Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@smartroad.gov.in` | `password` |
| **Worker** | `john.worker@smartroad.gov.in` | `password` |
| **Citizen** | `alice.citizen@gmail.com` | `password` |

---

## 📡 API Documentation

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | Login with email & password |
| `POST` | `/api/auth/register` | Register new user |
| `GET` | `/api/auth/me` | Get current user profile |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/reports` | List reports (paginated, filterable) |
| `GET` | `/api/reports/{id}` | Get report by ID |
| `POST` | `/api/report/submit` | Submit new report (multipart) |
| `PUT` | `/api/reports/{id}/assign` | Assign worker to report |
| `PUT` | `/api/reports/{id}/status` | Update report status |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/dashboard/summary` | Dashboard metrics summary |
| `GET` | `/api/dashboard/recent` | Recent incidents feed |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/analytics/severity-distribution` | Severity breakdown |
| `GET` | `/api/analytics/monthly-trends` | Monthly trend data |
| `GET` | `/api/analytics/ward-stats` | Per-ward statistics |
| `GET` | `/api/analytics/top-citizens` | Citizen leaderboard |

### AI Detection
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/detect/analyze` | Run AI analysis on image |

### Other
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/wards` | List municipal wards |
| `GET` | `/api/workers` | List field workers |
| `GET` | `/api/complaints` | List formal complaints |

---

## 🤖 AI Model Details

### Model Architecture
- **Base Model:** YOLOv8n (Nano variant for edge deployment)
- **Task:** Object Detection (pothole localization)
- **Export Format:** ONNX (Open Neural Network Exchange)
- **Input Size:** 640 × 640 pixels
- **Classes:** Pothole (single-class detection)

### Severity Classification Logic

The system uses a multi-factor scoring algorithm:

```
Severity Score = f(Bounding Box Area, Confidence, Edge Density, Contour Area)

CRITICAL  → Score ≥ 70  (Large area, high confidence, severe edge damage)
MODERATE  → Score 40–69 (Medium area, moderate damage indicators)
MINOR     → Score < 40  (Small area, low damage indicators)
```

### Training
The model was trained using:
- **Framework:** Ultralytics YOLOv8
- **Dataset:** Custom pothole detection dataset
- **Training Notebook:** `ai/train_yolo_colab.ipynb` (Google Colab compatible)
- **Export Script:** `ai/export_model.py` (PyTorch → ONNX conversion)

---

## 🖼️ Screenshots

### Admin Dashboard
> Real-time incident monitoring with geographic plotter and activity timeline

### Citizen Portal
> Report submission with live scan mode and gamification system

### Reports Registry
> Filterable incident log with severity badges and status tracking

### Analytics View
> Ward-level statistics, trend charts, and performance metrics

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

---

## 📄 License

This project is developed as part of an academic/civic technology initiative.

---

## 👤 Author

**Thanveer**
- GitHub: [@Thanveer265](https://github.com/Thanveer265)

---

<p align="center">
  <strong>Built with ❤️ for smarter cities and safer roads</strong>
</p>
