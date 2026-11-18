# IRON FORGE — Autonomous AI Fitness Management System

> "Understand the user. Build the plan. Track the journey. Adapt when life changes."

IRON FORGE is an intelligent, personalized full-stack fitness management application powered by a React frontend, Django REST backend, PostgreSQL relational database, persistent ChromaDB vector store, and a local Ollama AI engine running **Qwen 3 1.7B** (`qwen3:1.7b`) with embeddings via **nomic-embed-text**.

---

## System Architecture

```
                    React 19 + Tailwind CSS v4 Frontend (Vite)
                                      |
                                      | REST API (JWT Authenticated)
                                      v
                        Django 6.1 + Django REST Framework
                                      |
        +-----------------------------+-----------------------------+
        |                             |                             |
        v                             v                             v
PostgreSQL 18.7               ChromaDB Vector Store         Local Ollama Daemon
(Relational Master Truth)     (Semantic Fitness Memory)     (Private AI Inference)
- Users & Profiles            - User Fitness Profiles       - Model: qwen3:1.7b
- InBody Measurements         - Body Analysis Insights      - Embed: nomic-embed-text
- Fitness Goals & Splits      - Workout Splits & Notes      - Zero Cloud API Costs
- Meal Plans & Logs           - Isolated by user_id
```

---

## Directory Structure

All components are consolidated directly inside this project folder:

```
iron-evolve-main/
│
├── frontend/                     # React + Tailwind CSS Frontend
│   ├── src/
│   │   ├── api/client.js         # Centralized Axios API client
│   │   ├── context/AuthContext   # Global Auth & Onboarding State
│   │   ├── components/           # Navbar, Sidebar, ProtectedRoute, Layout
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx     # Command Center & Prioritization Engine
│   │   │   ├── Onboarding.jsx    # 8-Step Adaptive Setup Wizard
│   │   │   ├── Train.jsx         # Weekly Splits, Logger, Rest Timer, PRs
│   │   │   ├── Fuel.jsx          # Macros, Meal Plans, Food & Water Loggers
│   │   │   ├── ForgeAI.jsx       # Conversational RAG Assistant
│   │   │   ├── Evolve.jsx        # Transformation Trends & Scan Comparator
│   │   │   ├── ProfileSettings   # Editable Preferences & Plan Regeneration
│   │   │   ├── Login.jsx         # Auth + One-Click Demo Fill
│   │   │   └── Register.jsx      # New User Registration
│   │   ├── index.css             # Tailwind CSS v4 Charcoal & Red Theme
│   │   └── App.jsx               # React Router Routing
│   ├── package.json
│   └── vite.config.js
│
├── backend/                      # Django REST Backend
│   ├── manage.py
│   ├── config/                   # settings.py, urls.py, wsgi.py, asgi.py
│   ├── apps/
│   │   ├── accounts/             # JWT Auth, Register, Login, Current User
│   │   ├── profiles/             # UserProfile & Onboarding Step Tracker
│   │   ├── body_analysis/        # InBody PDF/Image Parser & Intelligence
│   │   ├── goals/                # Recommendation Engine (Bulk/Cut/Recomp)
│   │   ├── training/             # Workout Splits, Logging & Progressive Overload
│   │   ├── nutrition/            # TDEE, Katch-McArdle, Meal Plans & Food DB
│   │   ├── progress/             # Progress History & InBody Comparison
│   │   ├── chatbot/              # ChromaDB Vector RAG + Ollama Qwen 3
│   │   └── core/                 # Health Checks & Command Center Dashboard
│   ├── tests/                    # Automated Test Suite (7 tests passed)
│   └── requirements.txt
│
├── storage/
│   ├── chroma/                   # Persistent ChromaDB Vector Storage
│   └── uploads/                  # InBody Scans & Report Uploads
│
├── start.bat                     # Single-click Complete System Launcher
├── docker-compose.yml            # PostgreSQL Docker configuration
├── .env                          # Active Environment Configuration
├── .env.example                  # Environment Template
└── README.md                     # Comprehensive Guide
```

---

## Core Modules & Features

### 1. 8-Step Multi-Stage Onboarding
1. **Personal Profile**: Age, sex, height, weight, activity level.
2. **InBody Scan**: PDF/Image parsing or manual entry.
3. **Body Intelligence Report**: SMM ratio, body fat rating, visceral risk, and segmental balance.
4. **Fitness Goal**: Bulk, Cut, Recomposition, Maintain with system recommendation reason & override.
5. **Training Profile**: Experience, 2-6 training days, 30-90m duration, equipment, injury contraindications.
6. **Nutrition Profile**: Veg / Non-Veg / Eggetarian / Vegan, daily grocery budget, meal frequency.
7. **Personalized Plan Generation**: Previews generated workout split and tailored meal plan.
8. **Command Center Launch**: Persists all records to PostgreSQL and indexes vectors in ChromaDB.

### 2. Command Center Dashboard
- **Today's Mission**: Today's scheduled workout session, duration, exercises, and completion status.
- **Next Best Action**: Prioritization engine (e.g. workout pending, post-workout protein window, hydration checkpoint, recovery).
- **Daily Metrics**: Calories, Protein, Carbs, Fats, Water with percentage progress bars.
- **Save My Day Engine**: Instant adaptations for Missed Workout, Limited Time (20m), No Gym / Travel, Low Energy / Deload, Diet Disruption.

### 3. Train Module
- Weekly schedule with tabs for each session.
- Live active workout set logger (weight, reps, RPE).
- Built-in countdown rest timer (90s / customizable).
- Automated Personal Record (PR) detection.
- Progressive Overload recommendation engine.
- Exercise replacement matching muscle and equipment.

### 4. Fuel Module
- Real-time macro targets: Consumed vs Target vs Remaining.
- Starter food database with affordable Indian/global staples (Eggs, Chicken, Soya, Paneer, Oats, Rice, Dal).
- Meal plan with portion sizes, macros, cost estimates, and cooking instructions.
- Custom food creator and food logger.
- Hydration tracker with quick +250ml / +500ml logging.

### 5. FORGE AI Chatbot with ChromaDB RAG
- **Model**: Local Ollama `qwen3:1.7b`.
- **Embedding Model**: Local Ollama `nomic-embed-text`.
- **Vector DB**: ChromaDB persistent collection.
- **User Isolation**: Strictly filtered by `where={"user_id": str(user.id)}`.
- Grounded in authoritative user records: never hallucinates bodyweight or goals.

### 6. Evolve Module
- Longitudinal Recharts visualization tracking Weight, Muscle Mass, and Body Fat.
- Side-by-side InBody scan comparative engine with delta analysis.
- Progress measurement logger.

---

## Quick Start Guide

### Pre-requisites Verified in `D:\Dependencies`:
- Python 3.14 venv (`D:\Dependencies\Python\venv`)
- PostgreSQL 18.7 (Database `iron_forge`)
- Ollama running with `qwen3:1.7b` and `nomic-embed-text`
- Node.js & npm

### Starting the Application:

Simply double-click `start.bat` in the project root, or execute:

```powershell
# 1. Start Django Backend (Port 8000)
D:\Dependencies\Python\venv\Scripts\python.exe backend\manage.py runserver 0.0.0.0:8000

# 2. Start React Frontend (Port 5173)
cd frontend
npm run dev
```

### Accessing the Web Application:
- **Frontend App**: `http://localhost:5173`
- **Backend API**: `http://127.0.0.1:8000/api/`
- **System Health**: `http://127.0.0.1:8000/api/health/`

### Demo Credentials:
- **Username**: `warrior`
- **Password**: `forge123`
*(Or click "Load Demo Account" on the Login screen).*

---

## Running Automated Tests

```powershell
D:\Dependencies\Python\venv\Scripts\python.exe backend\manage.py test tests
```

Output:
```
Ran 7 tests in 23.512s
OK (Authentication, Isolation, InBody, Goals, Workouts, Nutrition, Dashboard)
```
