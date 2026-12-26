# Daymark

A calm, minimal productivity app for goals, daily priorities, habits, reminders and reflections.

## Features

- **Dashboard** with today’s priorities, goal progress, streaks and upcoming reminders
- **Goals and tasks** with milestones, deadlines and priorities
- **Monthly habit tracker** with streaks and completion rates
- **Calendar** with recurring events and reminders
- **Daily reflection** journal with a mood scale
- **Routine tracking** for water, sleep, exercise, study and more
- **Analytics** charts and an activity heatmap
- **Secure accounts** with JWT cookies, optional two-factor authentication and session management
- Light and dark themes

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Recharts, FullCalendar
- **Backend:** Node.js, Express, MongoDB (Mongoose)
- **Caching and jobs:** Redis, BullMQ
- **Testing:** Vitest, Jest, Supertest

## Architecture

```mermaid
flowchart LR
    Client[React app] --> API[Express API]
    API --> Mongo[(MongoDB)]
    API --> Redis[(Redis)]
    Redis --> Worker[Reminder worker]
    Worker --> Mongo
```

A separate worker handles reminders, so scheduled jobs don’t run inside the API process.

## Getting Started

### Prerequisites

- Node.js 20+ and npm 10+
- MongoDB running on `127.0.0.1:27017`
- Redis running on `127.0.0.1:6379` (on Windows, use [Memurai](https://www.memurai.com) or WSL2)

### Setup

```bash
git clone https://github.com/divyadharshini-1306/daymark.git
cd daymark
npm run install:all
cp client/.env.example client/.env
cp server/.env.example server/.env
```

In `server/.env`, set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to two different random strings. Run this once for each:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Run

Use a separate terminal for each command:

```bash
npm run dev:server   # API on http://localhost:5000
npm run dev:worker   # Reminder worker
npm run dev:client   # App on http://localhost:5173
```

## Testing

```bash
npm run test:client
npm run test:server   # needs MongoDB running
```

## Notes

- No email service is configured, so verification and password reset links are shown locally for development.
- Reminders appear as in-app notifications.
- For deployment, update the environment variables and set `COOKIE_SECURE=true`.