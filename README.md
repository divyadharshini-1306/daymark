# DAYMARK

> A calm, minimal, pastel-blue personal productivity platform combining goals, daily priorities, calendar reminders, an interactive monthly habit tracker, daily self-reflection, routine tracking, and progress analytics.

![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20MongoDB%20%7C%20Redis%20%7C%20BullMQ-6387C5)
![Design](https://img.shields.io/badge/Theme-Minimal%20Pastel--Blue%20%7C%20Light%20%26%20Dark-B9CDEB)
![Localhost](https://img.shields.io/badge/Environment-Localhost%20(No%20Docker)-EAF1FA)

---

## Features

- **Minimal Pastel-Blue Design System** — Inter typography, generous whitespace, subtle borders, light shadows, and synchronized Light & Dark themes persisted in MongoDB.
- **Authentication & Security** — Register, Login, Remember Me, Logout, Email Verification, Forgot/Reset Password, Session Management (view & revoke active sessions, logout other devices), Account Lockout after repeated failed attempts, Optional RFC 6238 TOTP Two-Factor Authentication + recovery codes, Helmet, strict CORS, request validation, and Redis-backed rate limiting.
- **Guided Onboarding** — Configure profile, occupation, time zone, focus areas, preferred theme, and notification preferences (with skip option).
- **Customizable Dashboard** — Greeting banner with Daymark blue lily artwork, 4 overview stats (Tasks Completed, Active Goals, Current Streak, Daily Completion ring), Today's Priorities, Mini Calendar, Goal Progress, Monthly Habit Tracker preview, Daily Reflection mood scale, Upcoming Reminders, plus show/hide/reorder controls saved to your account.
- **Goal Management** — Custom categories, start dates, deadlines, priorities, progress sliders, milestone checklists, linked tasks, archive/restore, and complete actions.
- **Calendar & Reminders (FullCalendar)** — Month, Week, Day, and Agenda views, drag-and-drop rescheduling, search, category filters, recurring events (`daily`, `weekly`, `monthly`), custom reminder times, and configurable view/week-start defaults.
- **Interactive Monthly Habit Tracker** — Sticky Habit column table, automatic day-count adjustment for 28/29/30/31-day months and leap years, future-date completion lock, duplicate-log prevention, completion percentages, streak tracking, Monthly Intention, Monthly Notes, and Monthly Reflection prompts.
- **Daily Reflection Journal** — Interactive 1–10 mood scale, mood category tags, guided calm writing prompts, one entry per date enforcement, date navigation, search, and journal history.
- **Daily Needs & Routine Tracker** — Custom daily targets (water, exercise, study hours, reading, sleep, meditation) with actual value logging and automatic completion percentage calculation.
- **Progress & Analytics (Recharts)** — Clean pastel-blue bar charts, line charts, progress bars, and activity heatmap powered by real MongoDB aggregation pipelines (`7d`, `30d`, `90d`, and custom date ranges).
- **Profile & Settings** — Editable profile details, secure avatar image upload (PNG/JPG/WebP, max 2 MB), working notification & calendar preferences, full JSON data export, and confirmed account deletion.

---

## Architecture

```mermaid
flowchart LR
    Client["React + Vite Frontend<br/>http://localhost:5173"] -->|HTTP-only Cookie + REST| API["Express.js API<br/>http://localhost:5000"]
    API -->|Source of Truth| Mongo[("MongoDB<br/>daymark")]
    API -->|Dashboard Cache & Rate Limit| Redis[("Redis<br/>127.0.0.1:6379")]
    API -->|Schedule / Cancel Jobs| Queue["BullMQ Queue<br/>daymark-reminders"]
    Queue --> Worker["Separate Worker Process<br/>server/src/worker.js"]
    Worker -->|Persistent In-App Notifications| Mongo
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ES6+), Tailwind CSS, React Router DOM, Axios, React Hook Form, Recharts, FullCalendar, Lucide React |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose |
| **Caching & Jobs** | Redis, ioredis, BullMQ (separate worker process) |
| **Security** | bcrypt, JWT in secure HTTP-only cookies, Helmet, CORS, express-validator, rate-limit-redis, RFC 6238 TOTP (Node `crypto`) |
| **Testing** | Vitest + React Testing Library (frontend), Jest + Supertest (backend) |

> **Intentionally excluded:** Docker, Docker Compose, Firebase, Supabase, PostgreSQL, and Next.js.

---

## Project Structure

```text
daily_tracker/
├── client/                     # React + Vite frontend (port 5173)
│   ├── src/
│   │   ├── assets/             # Theme-matched Daymark blue lily artwork
│   │   ├── components/
│   │   │   ├── auth/           # AuthLayout & Protected/Public route guards
│   │   │   ├── dashboard/      # MiniCalendarCard, HabitTrackerTable, MoodScale
│   │   │   ├── layout/         # AppShell, Sidebar, Topbar, MobileBottomNav, CommandSearchModal
│   │   │   └── ui/             # Reusable Button, Input, Card, Badge, Modal, Progress primitives
│   │   ├── config/             # Centralized navigation config
│   │   ├── context/            # ThemeContext, AuthContext
│   │   ├── lib/                # Axios client, date/leap-year utils, UI helpers
│   │   └── pages/              # Dashboard, Calendar, Goals, Habits, Reflection, Progress, Profile, Settings, Auth, Onboarding
│   ├── .env.example
│   └── package.json
├── server/                     # Express + Mongoose + Redis + BullMQ backend (port 5000)
│   ├── src/
│   │   ├── config/             # env.js, db.js, redis.js
│   │   ├── controllers/        # auth, user, session, goal, task, habit, event, reflection, requirement, analytics
│   │   ├── jobs/               # BullMQ queue.js & reminderWorker.js
│   │   ├── middleware/         # auth.js, validate.js, rateLimiter.js, errorHandler.js
│   │   ├── models/             # User, Session, Goal, Task, Habit, HabitLog, Event, Reflection, MonthlyReflection, DailyRequirement, DailyRequirementLog, Notification
│   │   ├── routes/             # Modular Express REST routers
│   │   ├── services/           # cache.service.js, dashboard.service.js, analytics.service.js
│   │   ├── utils/              # AppError, apiResponse, tokens, totp, dateUtils
│   │   ├── app.js              # Exported Express app (Supertest-friendly)
│   │   ├── server.js           # API server entry point
│   │   └── worker.js           # Separate BullMQ worker entry point
│   ├── tests/                  # Jest + Supertest integration & health tests
│   ├── uploads/                # Validated local profile avatars (gitignored)
│   ├── .env.example
│   └── package.json
├── .gitignore
├── package.json                # Root convenience scripts
└── README.md
```

---

## Local Development Setup (No Docker)

### Prerequisites

1. **Node.js** `>= 20` and **npm** `>= 10`
2. **MongoDB Community Server** running locally on `mongodb://127.0.0.1:27017`
   - On Windows: verify service status with `Get-Service MongoDB` and start with `Start-Service MongoDB`.
   - On macOS: `brew services start mongodb-community`
   - On Linux: `sudo systemctl start mongod`
3. **Redis** running locally on `redis://127.0.0.1:6379`
   - On Windows: install **Memurai Developer** (`winget install Memurai.MemuraiDeveloper`) or run `redis-server` inside WSL2 (`sudo apt install redis-server && sudo service redis-server start`).
   - On macOS: `brew services start redis`
   - On Linux: `sudo systemctl start redis-server`

> **Note:** If Redis is temporarily offline, the Express API still starts cleanly with clear console warnings, falls back to in-memory rate limiting, and serves uncached MongoDB records. Reminder jobs automatically recover from MongoDB when the worker connects to Redis.

### Installation

```bash
# 1. Install frontend and backend dependencies
npm run install:all

# 2. Create local environment files from templates
cp client/.env.example client/.env
cp server/.env.example server/.env
```

*(On Windows PowerShell use `Copy-Item client\.env.example client\.env` and `Copy-Item server\.env.example server\.env`.)*

Update `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in `server/.env` with strong random strings (32+ characters). You can generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Running the Application

Start each process in its own terminal from the project root:

```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Separate BullMQ reminder worker
npm run dev:worker

# Terminal 3 — Vite frontend (http://localhost:5173)
npm run dev:client
```

Open **`http://localhost:5173`** in your browser.

---

## Core API Endpoints

| Group | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh`, `GET /api/auth/me`, `POST /api/auth/verify-email`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `PATCH /api/auth/onboarding` |
| **Users & Security** | `GET/PATCH /api/users/profile`, `POST /api/users/avatar`, `PATCH /api/users/preferences`, `POST /api/users/change-password`, `POST /api/users/request-email-change`, `POST /api/users/confirm-email-change`, `POST /api/users/2fa/setup`, `POST /api/users/2fa/verify`, `POST /api/users/2fa/disable`, `GET /api/users/export`, `DELETE /api/users/account` |
| **Sessions** | `GET /api/sessions`, `DELETE /api/sessions/:id`, `POST /api/sessions/revoke-others` |
| **Goals & Tasks** | `GET/POST /api/goals`, `GET/PATCH/DELETE /api/goals/:id`, `POST /api/goals/categories`, `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id` |
| **Habits** | `GET/POST /api/habits`, `GET /api/habits/month`, `POST /api/habits/logs`, `POST /api/habits/toggle`, `PATCH/DELETE /api/habits/:id` |
| **Calendar Events** | `GET/POST /api/events`, `PATCH/DELETE /api/events/:id` |
| **Reflections** | `GET/POST /api/reflections`, `GET/PUT/DELETE /api/reflections/:dateKey`, `GET/PUT /api/reflections/monthly` |
| **Daily Routines** | `GET/POST /api/requirements`, `PUT /api/requirements/logs`, `GET /api/requirements/:id/history`, `PATCH/DELETE /api/requirements/:id` |
| **Dashboard & Analytics** | `GET /api/dashboard`, `GET /api/analytics`, `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all`, `DELETE /api/notifications/:id` |

---

## Testing

```bash
# Frontend tests (Vitest + React Testing Library)
npm run test:client

# Backend tests (Jest + Supertest against local daymark_test DB)
npm run test:server

# Production frontend build check
npm run build:client
```

The backend integration suite covers all 20 required scenarios (registration, duplicate rejection, bcrypt hashing, login/logout, invalid credentials, protected routes, strict user isolation, goals CRUD, habits & duplicate prevention, leap-year math, calendar events, daily reflections & duplicate prevention, analytics aggregations, theme persistence, password change, session revocation, reminder scheduling/cancellation) plus a complete end-to-end user workflow.

---

## Notes on Email & Push Delivery

No SMTP or push provider is configured for localhost development:
- Email verification, email change, and password reset generate SHA-256 hashed expiring tokens and display a clear localhost-only dev token/link.
- Reminders create **persistent in-app notifications** stored in MongoDB.

---

## Future Deployment

The frontend (`client/`) and backend (`server/`) are cleanly decoupled so they can be deployed separately later (e.g., frontend on Vercel, API + worker + managed MongoDB/Redis on your preferred cloud host) by updating environment variables and enabling `COOKIE_SECURE=true`.
