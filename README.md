# IRON FORGE — Real-Time Autonomous AI Fitness Intelligence Platform

> "Understand the user. Build the plan. Track the journey. Adapt when life changes."

IRON FORGE is a full-stack, real-time fitness intelligence platform built with React 19, Vite, Tailwind CSS v4, Daphne ASGI, Django Channels WebSockets, Django REST Framework, PostgreSQL 18, ChromaDB, and a local Ollama LLM (**Qwen 3 1.7B** `qwen3:1.7b` + **nomic-embed-text** embeddings).

---

## Application Screenshots

### 1. Live Command Center & Telemetry Dashboard
Real-time day/date/clock ticker, today's training mission, missed-workout rollover status, and daily calorie, protein, and hydration progress bars.

![IRON FORGE Dashboard](docs/screenshots/02-dashboard.png)

### 2. 7-Day Schedule, Strict Locking & Missed-Workout Rollover
Structured 6-day training schedule with automatic future-day locking, weekly adaptation selector, and missed-workout catch-up detection.

![Training Schedule & Day Locking](docs/screenshots/03-training-schedule.png)

### 3. Interactive Biomechanical Workout Avatar & Manual Set Logger
Real-time animated 2D SVG cybernetic musculature highlighting target & stabilizer muscles across 10 calibrated movements, paired with self-paced set logging and auto-advancement.

![Biomechanical Workout Avatar](docs/screenshots/04-biomechanical-avatar.png)

![Active Set Logging Player](docs/screenshots/04-workout-player.png)

### 4. Progress Hub & Set-by-Set Session Breakdown
Authoritative aggregates of completed workouts, total tonnage lifted, cumulative reps, and expandable exercise/set logs alongside longitudinal composition tracking.

![Progress Hub & Workout Logs](docs/screenshots/05-progress-hub.png)

### 5. Local Ollama AI Gym Trainer (`qwen3:1.7b`)
Direct local LLM coaching grounded in live database state with clean, plain-text formatting and instant contextual adaptation.

![AI Gym Trainer Chat](docs/screenshots/06-ai-trainer.png)

### 6. Minimalist Authentication
Clean White, Beige & Burgundy login interface with universal Arial typography.

![IRON FORGE Login](docs/screenshots/01-login.png)

---

## Minimalist White, Beige & Burgundy Design System

IRON FORGE uses a clean, high-contrast minimalist aesthetic designed for clarity and focus:
* **Color Palette**: Ivory canvas (`#fbfaf8`), warm beige elevated panels (`#f5f0e6`), crisp white cards (`#ffffff`), subtle borders (`#e6dfd3`), deep charcoal typography (`#171513`), and rich athletic burgundy accents (`#801426` / `#630c1c`).
* **Universal Arial Typography**: Enforced globally (`Arial, "Helvetica Neue", Helvetica, sans-serif`) with clean weight hierarchy, large high-contrast KPI numerals, and terse, minimal labels.
* **Focused Execution**: Zero clutter, streamlined navigation, split selection configured cleanly during onboarding or in Profile Settings, and self-paced workout logging.

---

## Real-Time Event-Driven Architecture

IRON FORGE synchronizes live clock telemetry, active workout sessions, set-by-set performance logs, personal records, progress analytics, and AI trainer context in real time.

```
                    React 19 + Tailwind CSS v4 Frontend (Vite)
                  [White, Beige & Burgundy + Arial Typography]
                                       |
                 +---------------------+---------------------+
                 | REST API (JWT)                            | WebSockets (One-Time Ticket)
                 v                                           v
       Django REST Framework                          Daphne ASGI Server
                 |                                           |
                 |                              Django Channels + Redis / InMemory
                 |                               (User-isolated groups: user_{id})
                 |                                           |
                 +---------------------+---------------------+
                                       |
        +------------------------------+------------------------------+
        |                              |                              |
        v                              v                              v
PostgreSQL 18                  ChromaDB Vector Store          Local Ollama Daemon
(Relational Master Truth,      (Semantic Fitness Memory)      (Direct /api/chat LLM)
 Activity & Event Outbox)      - Isolated by user_id          - Model: qwen3:1.7b
- Users & Audit Trail          - Historical Context           - Live DB Context
- Live Clock & Day Locking     - Embed: nomic-embed-text      - Clean Plain-Text Output
- 6-Day Splits & Auto-Rollover
- Manual Sets & Live PRs
```

For full WebSocket & event architecture details, see [REALTIME_IMPLEMENTATION.md](REALTIME_IMPLEMENTATION.md).

---

## Core Features & Capabilities

### 1. Live Date, Day & Time Telemetry
* **Real-Time Sync (`useLiveClock.js`)**: Automatically detects and ticks the live day of week, formatted date, live clock time, and time-of-day greeting across the Navbar, Command Center (`Dashboard`), and Training Schedule (`Train`).
* **Timezone Alignment**: Backend configured for `Asia/Kolkata` (`TIME_ZONE`) so schedule boundaries and daily session tracking align seamlessly with local midnight.

### 2. Strict Schedule Day Locking & Missed-Workout Rollover
* **Strict Day Locking**: Future workout days remain strictly locked until `12:00 AM` on their scheduled day. Completing today's workout locks repeat starts for the same day to protect recovery.
* **Automatic Missed-Workout Rollover**: If an earlier training day in the active week was missed, the backend detects the gap and compounds those missed movements into today's session (or allows shifting the rotation forward by 1 day), automatically marking both fulfilled on completion.

### 3. Self-Paced Workout Player & 10-Movement Biomechanical Avatar
* **Auto-Advancing Movement Flow**: Logging all target sets for a movement automatically triggers a confirmation banner and advances smoothly to the next exercise.
* **Interactive 2D SVG Biomechanical Avatar (`WorkoutAvatar.jsx`)**: High-FPS SVG anatomy engine featuring 10 calibrated movement models:
  * *Upper Body*: Overhead Press (`press`), Bench Press (`bench`), Skull Crushers / Pushdown (`triceps`), Biceps Curl (`curl`), Lateral Raise (`lateral`), Lat Pulldown / Row (`row`)
  * *Lower Body & Core*: Back Squat (`squat`), Deadlift / RDL (`deadlift`), Abdominal Crunch (`abs`), Standing Calf Raise (`calves`)
  * Live contraction phase indicators (`Concentric`, `Peak Contraction`, `Eccentric`, `Reset`) and glowing muscle highlights.
* **Manual Set Logging**: Clean table per movement with **Set #**, **Weight (kg)**, **Reps Done**, `+ Add Set`, `Delete Set`, and instant Epley 1RM Personal Record calculation.

### 4. Linear 8-Step Setup Wizard & Profile Split Control
Starts automatically on registration with persistent state:
1. **Profile**: Personal dimensions (Age, Sex, Height, Weight, Activity factor).
2. **Metrics**: Body composition diagnostics (SMM, PBF, Visceral fat, BMR).
3. **Analysis**: Metabolic baselines and body composition assessment.
4. **Goal**: Training objective (Body Recomposition, Hypertrophy / Lean Bulk, Cutting, Functional Strength).
5. **6-Day Split Architecture**: Configured in Onboarding or updated anytime in **Profile Settings** (`ProfileSettings.jsx`):
   * **Push / Pull / Legs (PPL)**
   * **Two Muscles Per Day (Double Split)**
   * **Single Muscle Per Day (Bro Split)**
6. **Nutrition**: Diet type (Non-Veg, Eggetarian, Vegetarian, Vegan), calorie & macro targets.
7. **Preview**: Immediate preview of the generated 6-day program + Day 7 recovery.
8. **Complete**: Launch directly into the Command Center.

### 5. Progress Hub (`Evolve`) & Security Audit Trail
* **Performance & Volume Analytics**: Aggregates total completed workouts, total volume lifted (kg), cumulative reps, and working sets with expandable set-by-set session logs.
* **Body Composition Charts**: Recharts trajectory plotting bodyweight, skeletal muscle mass, and body fat percentage.
* **User Activity Audit Log (`UserActivityLog`)**: Tracks `REGISTER`, `LOGIN`, `LOGOUT`, `WORKOUT_START`, `PERFORMANCE_LOG`, and `WORKOUT_COMPLETE` events with timestamps, IP address, and metadata via `GET /api/auth/activity/`.

### 6. AI Gym Trainer (`ForgeAI`)
* **Direct Ollama Inference**: Invokes local `qwen3:1.7b` via `/api/chat` grounded in live database state (today's schedule, logged volume, PRs, missed workouts, and protein/hydration targets).
* **Clean Professional Output**: Automatically strips `<think>` blocks, markdown asterisks (`*`, `**`), and shouting headers so every response reads cleanly like a knowledgeable strength coach.

### 7. Real-Time Multi-Tab Sync & Offline Queue
* **One-Time Ticket WebSockets**: Secure handshake (`POST /api/realtime/ticket/`) with user-isolated groups.
* **Multi-Tab & Offline Recovery**: Synchronizes workout state across tabs via `BroadcastChannel` and queues offline set logs in `localStorage` with `idempotency_key` replay.

---

## Directory Structure

```
iron-evolve-main/
│
├── frontend/                     # React 19 + Tailwind CSS v4 Frontend (Vite)
│   ├── src/
│   │   ├── api/client.js         # Centralized Axios API client
│   │   ├── context/AuthContext   # Global Auth & Onboarding State
│   │   ├── hooks/
│   │   │   ├── useLiveClock.js   # Live day, date, time & greeting hook
│   │   │   ├── useSessionTimer.js
│   │   │   └── useWorkoutRealtime.js
│   │   ├── components/           # Navbar, Sidebar, WorkoutPlayer, WorkoutAvatar
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx     # Live Command Center & Priority Directive
│   │   │   ├── Onboarding.jsx    # Linear 8-Step Setup Wizard
│   │   │   ├── Train.jsx         # Daily Schedule, Locking & Session Player
│   │   │   ├── Fuel.jsx          # Macros, Food & Water Loggers
│   │   │   ├── ForgeAI.jsx       # AI Gym Trainer Chatbot
│   │   │   ├── Evolve.jsx        # Progress Hub, Workout Logs & Composition Charts
│   │   │   ├── ProfileSettings   # Biometrics, Split Preferences & Account Settings
│   │   │   ├── Login.jsx         # Clean Authentication
│   │   │   └── Register.jsx      # New Athlete Registration
│   │   ├── index.css             # White, Beige & Burgundy Tokens + Arial Rules
│   │   └── App.jsx               # Application Routing
│   ├── package.json
│   └── vite.config.js
│
├── backend/                      # Django REST Backend
│   ├── manage.py
│   ├── config/                   # settings.py, urls.py, wsgi.py, asgi.py
│   ├── apps/
│   │   ├── accounts/             # JWT Auth, UserActivityLog Audit & Endpoints
│   │   ├── profiles/             # User Profiles & Onboarding State
│   │   ├── body_analysis/        # InBody Diagnostic Parsers & Metrics
│   │   ├── goals/                # Hypertrophy / Recomp Recommendation Engine
│   │   ├── training/             # 6-Day Splits, Day Locking, Rollover & Set Logger
│   │   ├── nutrition/            # Macro Calculations & Food Database
│   │   ├── progress/             # Evolve Analytics & Workout History
│   │   ├── chatbot/              # Gym Trainer RAG Context, Ollama & ChromaDB
│   │   ├── realtime/             # Channels Consumers, Events & Telemetry Services
│   │   └── core/                 # Health Checks, Dashboard & reset_all_data Command
│   ├── tests/                    # Automated Unit & QA Test Suites
│   ├── test_linear_flow.py       # 11-Step End-to-End Linear Verification Suite
│   ├── test_ai_queries.py        # Ollama Plain-Text & Accuracy Verification
│   └── requirements.txt
│
├── storage/                      # Vector DB & Uploads
│   ├── chroma/
│   └── uploads/
│
├── start.bat                     # Unified Single-Click Windows Launcher
└── README.md                     # Project Documentation
```

---

## Quick Start Guide

### Prerequisites
* Python 3.12+ (or configured venv)
* PostgreSQL 18 (Database `iron_forge`, listening on port `5432`)
* Ollama running locally with `qwen3:1.7b` and `nomic-embed-text`
* Node.js & npm

### Starting with the Unified Windows Launcher
Double-click `start.bat` in the project root. The launcher automatically:
1. Verifies/starts PostgreSQL 18 on port `5432`.
2. Verifies/starts the local Ollama AI daemon.
3. Synchronizes Django migrations and runs `reset_all_data --no-demo` for a clean login start.
4. Starts the Django backend server (`0.0.0.0:8000`) and Vite frontend dev server (`localhost:5173`).
5. Opens the application at `http://localhost:5173/login`.

### Manual Server Startup
```powershell
# 1. Start Django Backend (Port 8000)
python backend/manage.py runserver 0.0.0.0:8000

# 2. Start React Frontend (Port 5173)
cd frontend
npm run dev
```

### Access URLs
* **Frontend UI**: `http://localhost:5173`
* **Backend API**: `http://127.0.0.1:8000/api/`
* **WebSockets**: `ws://127.0.0.1:8000/ws/realtime/`
* **System Health**: `http://127.0.0.1:8000/api/health/`

---

## Running Verification & Automated Tests

```powershell
# Full 11-step linear end-to-end verification (Auth, Locking, Rollover, Progress, Audit Logs)
cd backend
python test_linear_flow.py

# Ollama AI trainer response & formatting verification
python test_ai_queries.py

# Django unit & realtime tests
python manage.py test apps.realtime.tests tests.test_backend

# Frontend production build check
cd ../frontend
npm run build
```
