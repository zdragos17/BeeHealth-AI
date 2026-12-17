# BeeHealth

A distributed IoT and AI system for non-invasive honeybee colony monitoring. The platform combines microclimate telemetry (temperature and humidity), operational apiary records, and automated acoustic classification to enable early detection of possible queenlessness.

Developed at the **Technical University of Cluj-Napoca**, Faculty of Automation and Computer Science (Automation and Applied Informatics specialization, 2026–2027).

---

## Architecture

The system consists of four main components, complemented by a local SMTP server for email delivery and an external LLM API for the beekeeping assistant:

1. **Edge Node (`raspberry-pi/client.py`):** reads temperature and humidity via Linux IIO (`sysfs`), records mono WAV audio samples via ALSA (`arecord`), and communicates with the backend over an authenticated HTTP session with CSRF protection.
2. **Backend Server (`beehealth/`):** Spring Boot REST API, MySQL persistence via Spring Data JPA / Hibernate, session-based authentication with BCrypt and CSRF, command orchestration for the Raspberry Pi, real-time notifications via WebSocket/STOMP, and email delivery through Mailpit.
3. **AI Microservice (`ai-service/`):** Flask API that accepts audio files via `POST /predict`, computes Mel spectrograms (128 bands), and returns the `confidence` score for the `QUEENLESS` class using a Keras CNN.
4. **Web Client (`beehealth-front/`):** React + Vite SPA featuring interactive Recharts visualizations, full apiary/hive management, remote live capture triggering on the Raspberry Pi, and instant STOMP updates.

```text
[Raspberry Pi (Python)] ── HTTP/REST + CSRF ──▶ [Spring Boot Backend :8080] ◀── REST + STOMP/WS ── [React SPA :5173]
                                                   │          │          │
                                                   ▼          ▼          ▼
                                            [MySQL :3306] [Mailpit]  [Flask AI :5000]
                                                          (:1025/8025)   (Keras CNN)
                                                   │
                                                   ▼
                                          [External LLM API]
                                          (OPENAI_API_KEY)
```

---

## Repository Structure

```text
.
├── beehealth/                    # Java backend (Spring Boot 4.1.1, Maven, JDK 21)
│   ├── pom.xml
│   └── src/main/resources/application.properties
├── beehealth-front/              # React 19 + Vite + Tailwind + Recharts frontend
│   └── src/
│       ├── pages/
│       └── services/             # api.js (Axios + CSRF), notifications.js (STOMP)
├── ai-service/                   # Python Flask + TensorFlow/Keras microservice
│   ├── api.py
│   ├── figuri.py                 # Dataset distribution and confusion matrix
│   └── model_albine_medical_smart.keras
├── raspberry-pi/
│   └── client.py                 # Edge client (Linux IIO, ALSA arecord, polling)
├── seed_demo_2.py                # Demo data seeding via authenticated REST calls
├── diagrame_mermaid.md           # Block, ER, Use-Case, and sequence diagrams
└── documentatie_proiect.tex      # Technical documentation in LaTeX
```

---

## Tech Stack

| Component | Technologies / Versions |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot `4.1.1`, Spring Web MVC, Data JPA (Hibernate), Security, WebSocket (STOMP), Validation, `spring-boot-starter-mail`, `springdoc-openapi-starter-webmvc-ui` `2.5.0`, Maven |
| **Database** | MySQL / MariaDB (XAMPP, `beehealth_db` schema, port `3306`), 10 JPA entities (`users`, `apiaries`, `hives`, `sensor_data`, `alerts`, `hive_analyses`, `inspections`, `treatments`, `harvests`, `email_verification_tokens`) |
| **Local Email** | Mailpit (SMTP `:1025`, web UI `:8025`) |
| **Frontend** | React `19.3.1`, React Router DOM `7.18.5`, Axios `1.21.0`, `@stomp/stompjs` `7.5.0`, Recharts `3.10.1`, Vite `8.3.5`, Tailwind PostCSS `4.3.3`, `lucide-react` `1.65.0`, Oxlint `1.90.0` |
| **AI Microservice** | Python, Flask, TensorFlow/Keras, `librosa`, NumPy (port `5000`) |
| **Edge Client** | Python `requests`, Linux IIO `sysfs`, ALSA `arecord` |

---

## Key Features

- **Authentication & security:** registration with UUID email verification token (24 h expiry, delivered via Mailpit), session-based login (`JSESSIONID`), BCrypt password hashing, CSRF protection (`X-XSRF-TOKEN`), and explicit `401 Unauthorized` blocking for unauthenticated WebSocket handshakes.
- **Full apiary management (CRUD):** apiaries, hives (with per-apiary filtering), inspections, treatments, and harvests (including annual totals per apiary).
- **Dual-mode acoustic monitoring:** manual `.wav` file upload (*AI Audio (.wav)*) or remote recording triggered on the Raspberry Pi (*AI Audio (Live Pi)*).
- **Smart alerting & live updates:** sequential deduplication of active alerts, real-time toast notifications on `/user/queue/alerts`, live hive status sync on `/user/queue/hive-updates`, and email reports wrapped in `try/catch` (so SMTP outages do not roll back database transactions).
- **Transactional alert resolution:** resolving an alert automatically logs an inspection record and updates the hive status within the same database transaction.
- **Statistics & telemetry:** `PieChart` showing hive status distribution and a dual-axis `LineChart` (temperature °C / humidity %) filterable by apiary, hive, and time range (*All History*, *7 Days*, *24 Hours*).
- **AI beekeeping assistant:** conversational endpoint exposed at `POST /api/v1/ai-consultant/ask`.

---

## AI Module & Decision Thresholds

### Preprocessing & CNN Architecture
- Input: mono audio loaded at **22.05 kHz** (automatically resampling 16 kHz Raspberry Pi recordings), fixed duration of **5 seconds**.
- Feature extraction: **128-band** Mel spectrogram converted to decibels → `128 × 216 × 1` tensor.
- Architecture: `Conv2D(32, 3x3, ReLU)` → `MaxPooling2D(2x2)` → `Conv2D(64, 3x3, ReLU)` → `MaxPooling2D(2x2)` → `Flatten` → `Dense(64, ReLU)` → `Dropout(0.50)` → `Dense(2, Softmax)`.

### Evaluation on the BeeTogether Dataset
On the test split (**79,168 samples** out of 395,836 segments: 276,530 *Healthy* and 119,306 *Queenless*):

| Actual Class | Predicted Healthy | Predicted Queenless |
| :--- | :---: | :---: |
| **Healthy** | 54,277 | 1,030 |
| **Queenless** | 6,719 | 17,142 |

- **Overall accuracy:** `90.21%` (71,419 / 79,168)
- **Queenless:** precision `94.3%`, recall `71.8%`, F1-score `81.6%`
- **Healthy:** precision `89.0%`, recall `98.1%`

### Backend Decision Thresholds (`HiveAnalysisService`)
To offset the lower recall on the *Queenless* class, the backend decouples classification from the binary `0.50` cutoff:
- `confidence < 0.35` → **`NORMAL`**
- `0.35 <= confidence <= 0.65` → **`INCERT`** (`WARNING` alert)
- `confidence > 0.65` → **`ORFAN`** (`CRITICAL` alert)

---

## API & WebSocket Summary

The backend exposes **50 REST endpoints** under `/api/v1` (also documented via Swagger UI at runtime):

| Group | Main Prefixes |
| :--- | :--- |
| Auth & User | `/api/v1/auth/{csrf,register,verify,login,logout}`, `/api/v1/users/me` |
| Apiaries & Hives | `/api/v1/apiaries`, `/api/v1/hives` (`analyze-quick`, `{id}/analyze-audio`, `{id}/link-hardware`, `{id}/trigger-pi-record`, `{id}/check-pi-command`) |
| Telemetry & Alerts | `/api/v1/sensors`, `/api/v1/alerts` |
| Apiary Records | `/api/v1/inspections`, `/api/v1/treatments`, `/api/v1/harvests` |
| Analytics & Dashboard | `/api/v1/analytics` (`health-report`, `summary`, `alerts/{id}/resolve`, `alerts/active`, `sensors/batch`), `/api/v1/dashboard/stats` |
| AI Assistant | `/api/v1/ai-consultant/ask` |

**WebSocket / STOMP:** `/ws` endpoint (allowed origin `http://localhost:5173`), user-specific destinations `/user/queue/alerts` and `/user/queue/hive-updates`.

> **Multipart contract note:** Java endpoints expect the form field `file`, while the Flask microservice (`POST /predict`) expects `audio`.

---

## Local Setup

### Prerequisites
- **JDK 21** and **Apache Maven**
- **MySQL / MariaDB** (e.g., via **XAMPP**, running on port `3306`) with the `beehealth_db` database created
- **Mailpit** (optional, for capturing account verification emails and analysis reports locally)
- **Node.js** & `npm`
- **Python 3** and [`uv`](https://docs.astral.sh/uv/) (for the AI microservice and seeding script)
- *(Optional)* **Raspberry Pi** with an IIO sensor and USB ALSA microphone (`plughw:2,0`)

### 1. Database & Mailpit
1. Start **MySQL** in XAMPP and create the `beehealth_db` schema.
2. Start **Mailpit** (SMTP on `1025`, web UI at `http://localhost:8025`).

### 2. AI Microservice (port `5000`)
```bash
cd ai-service
uv venv
uv pip install flask tensorflow librosa numpy
uv run python api.py
```

### 3. Spring Boot Backend (port `8080`)
Set the `OPENAI_API_KEY` environment variable if you want to use the beekeeping assistant (`/api/v1/ai-consultant/ask`), then start the server:
```bash
cd beehealth
export OPENAI_API_KEY="your_openai_key"   # PowerShell: $env:OPENAI_API_KEY="your_openai_key"
mvn spring-boot:run
```
Tables are created and updated automatically by Hibernate (`spring.jpa.hibernate.ddl-auto=update`).

### 4. React Frontend (port `5173`)
```bash
cd beehealth-front
npm install
npm run dev
```
Open `http://localhost:5173`.

### 5. Seed Demo Data (optional)
`seed_demo_2.py` populates the demo account (`demo@beehealth.ro`, 3 apiaries, 9 hives, and historical sensor/harvest records) strictly via REST calls:
```bash
uv run --with requests python seed_demo_2.py
```

### 6. Raspberry Pi Edge Client (optional)
Pass credentials via environment variables (or CLI arguments) instead of hardcoding them:
```bash
cd raspberry-pi
python3 client.py
```
The client polls `check-pi-command` every **2 s**, captures mono **16 kHz / 5 s** WAV clips using `arecord` (`plughw:2,0`), and sends telemetry every **1800 s** (as well as right after each recording).

---

## Future Improvements

- Add pinned dependency files (`requirements.txt` / `pyproject.toml`) for `ai-service` and `raspberry-pi`.
- Replace the in-memory command queue (`ConcurrentHashMap`) with a persistent broker (Redis / RabbitMQ) and enforce a database-level unique constraint for active alerts.
- Upgrade the prototype DHT11 sensor to an industrial I2C sensor (SHT31 / BME280).
- Remove the fixed `setTimeout(8500)` in `HiveList.jsx` and drive UI updates solely from the `/user/queue/hive-updates` STOMP event.
- Introduce versioned database migrations (Flyway / Liquibase), STOMP frame-level CSRF checks, and production SMTP configuration sending alerts only on state transitions (`NORMAL` → `ORFAN`).

---

## Author

**Neag Vasile-Dragoș**  
Faculty of Automation and Computer Science, Technical University of Cluj-Napoca
