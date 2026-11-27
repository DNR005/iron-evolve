# IRON FORGE — Real-Time Autonomous AI Fitness Intelligence Platform

> "Understand the user. Build the plan. Track the journey. Adapt when life changes."

IRON FORGE is an intelligent, personalized full-stack real-time fitness intelligence platform powered by a React 19 frontend, Daphne ASGI server, Django Channels WebSockets, Django REST framework, PostgreSQL relational database, persistent ChromaDB vector store, and a local AI engine running **Qwen 3 1.7B** (`qwen3:1.7b`) with embeddings via **nomic-embed-text**.

---

## Minimalist White & Beige Design System

The application features a clean, professional, high-performance UI:
* **Color Palette**: Off-white/ivory canvas (`#fbfaf8`), warm beige elevated surfaces (`#f5f0e6`), crisp white cards (`#ffffff`), subtle borders (`#e6dfd3`), stone/charcoal text (`#171513`), and warm luxury bronze/gold accents (`#c29d59`).
* **Minimal Typography**: Built with **Arial**, high-contrast **bold** headers, clean **italic** details, and terse, high-impact wordings.
* **Productivity First**: Fast, clean interactions with zero clutter, real-time multi-tab state sync, and zero forced workout timers.

---

## Real-Time Event-Driven Architecture

IRON FORGE includes a complete real-time event system synchronizing live workout telemetry, set logging, personal records, dashboard analytics, and AI context without browser refreshes.

```
                    React 19 + Tailwind CSS v4 Frontend (Vite)
                     [Minimal White & Beige + Arial Typography]
                                       |
                 +---------------------+---------------------+
                 | REST API (JWT)                            | WebSockets (One-Time Ticket)
                 v                                           v
       Django REST Framework                          Daphne ASGI Server
                 |                                           |
                 |                              Django Channels + Redis / InMemory
                 |                               (User-isolated groups: `user_{id}`)
                 |                                           |
                 +---------------------+---------------------+
                                       |
        +------------------------------+------------------------------+
        |                              |                              |
        v                              v                              v
PostgreSQL 18.7                ChromaDB Vector Store          Local Ollama Daemon
(Relational Master Truth &     (Semantic Fitness Memory)      (Gym Trainer Persona)
 Transactional Event Outbox)   - Isolated by user_id          - Model: qwen3:1.7b
- Users & Biometrics           - Historical Context           - Live RAG Telemetry
- 6-Day Workout Splits         - Embed: nomic-embed-text      - Instant Rule Fallback
- Manual Sets & Live PRs
- Durable Event Outbox
```

For complete technical documentation, see [REALTIME_IMPLEMENTATION.md](file:///d:/Projects/iron-evolve-main/REALTIME_IMPLEMENTATION.md).

---

## Core Features & Capabilities

### 1. Complete Real-Time Synchronization
* **WebSocket Handshake**: Authenticated with short-lived, one-time connection tickets (`POST /api/realtime/ticket/`) preventing credential leaks in query parameters.
* **Multi-Tab Sync**: Synchronizes workout progress, timer state, and logged sets across all open browser tabs via `BroadcastChannel`.
* **Offline Action Recovery**: Automatically queues set logging operations in `localStorage` when offline and replays them with authoritative backend idempotency keys (`idempotency_key`) upon reconnection.
* **Live Personal Record Engine**: Calculates 1RM via Epley's formula upon every logged set and immediately broadcasts `analytics.personal_record_achieved` with live achievement toasts.
* **Live Connection Indicator**: Visual status indicator in the navbar (`LIVE`, `RECONNECTING`, `SYNCING`, `OFFLINE`).

### 2. Linear 8-Step Setup Wizard
Starts immediately upon first-time sign up or login with complete data persistence:
1. **Profile**: Personal dimensions (Age, Sex, Height, Weight, Activity factor).
2. **Metrics**: Diagnostic body composition (SMM, PBF, Visceral fat, BMR).
3. **Analysis**: Visual body composition assessment and metabolic baselines.
4. **Goal**: Target direction (Recomposition, Hypertrophy/Bulk, Cutting, Strength).
5. **6-Day Split Selection**: Choice between 3 distinct architectures:
   * **Push / Pull / Legs (PPL)**
   * **Two Muscles Per Day (Double Split)**
   * **Single Muscle Per Day (Bro Split)**
6. **Nutrition**: Diet type (Non-Veg, Eggetarian, Vegetarian, Vegan), daily calories & protein.
7. **Preview**: Immediate preview of the 6-day generated schedule.
8. **Complete**: 1-click launch into the Command Center.

### 3. 6-Day Workout Scheduling & 3 Split Types
Every day of the 6 scheduled days has structured exercises with Day 7 as an active recovery day:
* **Push / Pull / Legs (PPL)**: Push A, Pull A, Legs A, Push B, Pull B, Legs B.
* **Two Muscles Per Day**: Chest & Triceps, Back & Biceps, Shoulders & Abs, Quads & Calves, Chest & Back, Hamstrings & Arms.
* **Single Muscle Per Day**: Dedicated single muscle focus (Chest, Back, Shoulders, Arms, Legs, Core & Conditioning).
* **Week-to-Week Adaptation (Weeks 1 to 4)**: Workouts rotate dynamically every week to promote continuous progressive overload and avoid plateaus:
  * *Week 1*: Hypertrophy volume (8–12 reps, 3 sets).
  * *Week 2*: Progressive overload intensity (6–8 compound reps, 4 sets).
  * *Week 3*: Angle variations & isolation (10–14 reps).
  * *Week 4*: Peak pump & drop sets (12–15 reps).

### 4. Missed Workout Intelligence & Auto-Merging
If a user misses a workout, the app never lets them fall behind:
* **Missed Workout Alert**: Automatically detects if yesterday or a previous day was uncompleted.
* **Merge Muscles into Today**: Merges the missed muscle group directly into today's session. The athlete performs both workouts / both muscles in one combined session.
* **Shift Schedule**: Shifts the 6-day rotation forward by 1 day so no workout is skipped.

### 5. Self-Paced Workout Player & Realistic Anatomical Musculature
* **Zero Forced Timers**: No countdown clocks rushing the user. Athletes log at their own pace.
* **Manual Set Logging**: Clean table per movement with **Set #**, **Weight (kg)**, **Reps Completed**, and a **[✓] Log** button. Quick `+ Add Set`, `Edit`, and `Delete Set` controls.
* **Realistic 2D SVG Anatomical Engine**: High-FPS GPU-accelerated graphics featuring:
  * **Complete Anatomical Musculature**: Pectorals (clavicular & sternal heads), anterior/lateral/posterior deltoids, latissimus dorsi, trapezius, biceps brachii, triceps brachii (lateral, long & medial heads), quadriceps with teardrop vastus medialis, glutes, hamstrings, and segmented rectus abdominis.
  * **Dynamic Glowing Contractions**: High-intensity warm amber-to-crimson illumination highlighting working target muscles in real time during movement eccentric/concentric phases.
  * **Active Synergist & Biomechanical Cues**: Displays primary movers, supporting stabilizers, and concise form execution cues.

### 6. Real-Time Telemetry & Session History Log
* **Authoritative Timestamps**: Captures exact start, pause, resume, and completion dates and times (`started_at`, `paused_at`, `completed_at`).
* **Session Telemetry**: Records duration in minutes, cumulative volume lifted in kilograms, total sets performed, and exact timestamps per set.
* **History & Activity Log Tab**: Integrated into the Training page allowing users to inspect past workouts, observe tonnage progression, and view set-by-set telemetry.

### 7. AI Gym Trainer (Live Knowledge & Persona)
Powered by local RAG, live database context, and an elite strength coach persona:
* Answers like a direct, commanding, motivating gym trainer.
* Grounded in live database status:
  * *"How is my workout going?"* &rarr; Reports active split, weekly consistency count, and recent PRs.
  * *"Which workout should I do now?"* &rarr; Details today's scheduled session, target muscle groups, and key exercises.
  * *"What about tomorrow's workout?"* &rarr; Previews tomorrow's scheduled focus and recovery/protein prep.
  * *"What about if I miss one day?"* &rarr; Explains merging the missed muscles into tomorrow vs. shifting the rotation.

---

## Directory Structure

```
iron-evolve-main/
│
├── frontend/                     # React 19 + Tailwind CSS v4 Frontend (Vite)
│   ├── src/
│   │   ├── api/client.js         # Centralized Axios API client
│   │   ├── context/AuthContext   # Global Auth & Onboarding State
│   │   ├── components/           # Navbar, Sidebar, WorkoutPlayer, ExerciseMotionGraphic
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx     # Command Center & Directives
│   │   │   ├── Onboarding.jsx    # Linear 8-Step Setup Wizard
│   │   │   ├── Train.jsx         # 6-Day Split Engine, Missed Catchup, Week Selector
│   │   │   ├── Fuel.jsx          # Macros, Food & Water Loggers
│   │   │   ├── ForgeAI.jsx       # AI Gym Trainer Chatbot
│   │   │   ├── Evolve.jsx        # Transformation Trends & Measurement Logger
│   │   │   ├── ProfileSettings   # Preferences & Account Settings
│   │   │   ├── Login.jsx         # Clean Auth + One-Click Demo
│   │   │   └── Register.jsx      # New Athlete Registration
│   │   ├── index.css             # White & Beige Design Tokens + 60 FPS Keyframes
│   │   └── App.jsx               # Application Routing
│   ├── package.json
│   └── vite.config.js
│
├── backend/                      # Django REST Backend
│   ├── manage.py
│   ├── config/                   # settings.py, urls.py, wsgi.py, asgi.py
│   ├── apps/
│   │   ├── accounts/             # JWT Authentication & User Profiles
│   │   ├── profiles/             # User Profiles & Onboarding State
│   │   ├── body_analysis/        # InBody Diagnostic Parsers & Metrics
│   │   ├── goals/                # Hypertrophy / Recomp Recommendation Engine
│   │   ├── training/             # 6-Day Split Generator, Missed Merging, Set Logger
│   │   ├── nutrition/            # Macro Calculations & Food Database
│   │   ├── progress/             # Progress Measurements
│   │   ├── chatbot/              # Gym Trainer RAG Context & ChromaDB
│   │   └── core/                 # Health Checks & Dashboard Endpoints
│   ├── tests/                    # Automated Test Suite (7 tests passed)
│   └── requirements.txt
│
├── storage/                      # Vector DB & Uploads
│   ├── chroma/
│   └── uploads/
│
├── start.bat                     # Single-click launcher
└── README.md                     # Comprehensive Guide
```

---

## Quick Start Guide

### Pre-requisites:
- Python 3.14 venv (`D:\Dependencies\Python\venv`)
- PostgreSQL 18.7 (Database `iron_forge`)
- Ollama running with `qwen3:1.7b` and `nomic-embed-text`
- Node.js & npm

### Starting the Application:
Simply double-click `start.bat` in the project root, or execute:

```powershell
# 1. Start Daphne ASGI Server with WebSockets (Port 8000)
D:\Dependencies\Python\venv\Scripts\python.exe -m daphne -b 127.0.0.1 -p 8000 config.asgi:application

# 2. Start React Frontend (Port 5173)
cd frontend
npm run dev
```

### Access URLs:
* **Frontend UI**: `http://localhost:5173`
* **Backend API & WebSockets**: `http://127.0.0.1:8000/api/` & `ws://127.0.0.1:8000/ws/realtime/`
* **System Health**: `http://127.0.0.1:8000/api/health/`

### Demo Credentials:
* **Username**: `warrior`
* **Password**: `forge123`

---

## Running Automated Tests

```powershell
python backend/manage.py test apps.realtime.tests tests.test_backend
```

Output:
```
Ran 18 tests in 36.565s
OK (WebSocket Authentication, Channel Group Isolation, PR Epley Engine, Transactional Outbox, Idempotency, 6-Day Workouts, Nutrition, Dashboard)
```
