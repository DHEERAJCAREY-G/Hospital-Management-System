# MedNexus — Smart Hospital Management System

A full-stack, role-based Hospital Management System connecting **Patients**, **Doctors**, and **Super Admins** with conflict-free appointment scheduling, leave limit governance, digital prescriptions, simulated payments, and real-time hospital analytics.

## Tech Stack
- **Frontend:** React 18 (Vite), React Router, Recharts, Lucide Icons
- **Backend:** Java 21, Spring Boot 3.4, Spring Security (JWT RBAC), Spring Data JPA
- **Database:** Embedded H2 (zero-config default) + PostgreSQL profile ready (`application-postgres.properties`)
- **Testing:** JUnit 5, Mockito, Spring Boot MockMvc Integration Tests
- **Deployment:** Multi-stage Dockerfiles + `docker-compose.yml` (Nginx reverse proxy)

## Demo Credentials (Pre-seeded on Startup)
| Portal | Email | Password |
|---|---|---|
| **Patient** | `patient@mednexus.com` | `patient123` |
| **Doctor (Cardiology)** | `dr.sharma@mednexus.com` | `doctor123` |
| **Doctor (Neurology)** | `dr.patel@mednexus.com` | `doctor123` |
| **Super Admin** | `admin@mednexus.com` | `admin123` |

*(Additional doctors and patients are also seeded automatically on boot.)*

## Key Features
### Patient Portal (`/patient`)
- Self-registration & JWT login
- Browse clinical departments, doctors, treatments, and transparent pricing
- Real-time available slot picker (automatically excludes booked slots, off days, and approved doctor leaves)
- Cancel appointments (with automatic simulated refund if paid)
- View & print digital prescriptions (PDF-ready print layout)
- Simulated invoice checkout (`CARD`, `UPI`, `NETBANKING`) with transaction receipt reference

### Doctor Portal (`/doctor`)
- Daily & upcoming appointment queue
- Consolidated patient medical history & past prescriptions across departments
- Structured digital prescription builder (diagnosis, multiple medications, dosage, frequency, duration, follow-up date)
- Editable weekly working hours & slot duration (Mon–Sun)
- Leave request submission with real-time annual/monthly quota meters and impacted-appointment count

### Super Admin Portal (`/admin`)
- Interactive analytics dashboard (Recharts): visits by department, status breakdown, doctor performance, department revenue
- Full doctor CRUD: create, edit fees/rooms/leave limits, pause/activate availability
- Leave approval queue enforcing annual/monthly quotas and concurrent department coverage limits
- Auto-flagging overlapping appointments as `NEEDS_RESCHEDULE` upon leave approval
- One-click rescheduling across doctors/dates using live availability slots
- Manage departments & treatment catalog

## Running Locally
### Backend (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
Runs on `http://localhost:8080`. H2 console: `http://localhost:8080/h2-console` (`jdbc:h2:mem:hospitaldb`, user `sa`, empty password).

### Run Backend JUnit Tests
```bash
cd backend
mvn test
```

### Frontend (React Vite)
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5173` (proxies `/api` to `http://localhost:8080`).

### Run with Docker Compose
```bash
docker compose up --build
```
- Frontend (Nginx): `http://localhost`
- Backend API: `http://localhost:8080`
