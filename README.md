<div align="center">

# 🛡️ ThreatWatch

**An early-warning system for insider threats.**

Every action a user takes gets a risk score from 0 to 100, a plain-English reason, and, if it looks dangerous, an alert on the analyst's screen the moment it happens.

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Isolation%20Forest-F7931E?logo=scikitlearn&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

[Features](#features) · [How scoring works](#how-scoring-works) · [Run it](#run-it) · [Demo script](#two-minute-demo) · [API](#api) · [Known issues](#known-issues)

<img src="docs/dashboard.webp" alt="ThreatWatch dashboard with stat cards, open alerts, highest risk users and a risk timeline" width="100%">

</div>

## The problem

Firewalls watch the outside. An insider already has a login. When someone in Engineering downloads 980 MB of financial records at 2 AM, every permission check passes; only the *pattern* is wrong.

ThreatWatch looks at the pattern. It combines fixed security rules, which are predictable and easy to defend, with an anomaly-detection model, which reacts to combinations nobody wrote a rule for.

## Features

### 📊 Threat dashboard

Users tracked, open alerts, high-risk users, the latest incidents, and average risk by hour of the day against the alert threshold. It refreshes every 6 seconds. *(Pictured above.)*

### 🚨 Live alerts

<img src="docs/live-alert.webp" alt="Two live alert pop-ups, one HIGH and one CRITICAL" width="45%" align="right">

An event scoring **65 or more** opens an alert and is pushed to every open dashboard over a WebSocket, with no page refresh.

The pop-up shows who, what and how risky, colour-coded by severity, and dismisses itself after five seconds. If the connection drops, the dashboard reconnects by itself.

<br clear="right">

### ⚡ Log simulator

Pick a scenario or edit the JSON, submit it, and see the score, the severity and the reasoning.

<img src="docs/simulate.webp" alt="Log simulator showing a mass download scored 84.4, CRITICAL, with its explanation" width="100%">

### 🔔 Alert workflow

Each alert carries its explanation and moves from **Open** to **Acknowledged** to **Resolved**.

<img src="docs/alerts.webp" alt="Alert management page with ACK and RESOLVE buttons" width="100%">

### 👥 User risk monitor

Everyone ranked by current risk, with search and severity filters.

<img src="docs/users.webp" alt="User list sorted by risk score" width="100%">

### 🔍 User profile

A risk gauge, the trend over the last 20 events, and the activity behind it. One spike in a calm line is exactly what an analyst is looking for.

<img src="docs/user-detail.webp" alt="Profile of dave.wilson with a risk gauge of 84 and a single spike in the trend" width="100%">

### 🔐 Sign-in and roles

Passwords are hashed with bcrypt and sessions use JWTs. Any signed-in user can work with alerts; only an **admin** can retrain the model.

## How scoring works

```mermaid
flowchart LR
    A[Activity log] --> B[8 features]
    B --> C[Rule score<br/>0 to 100]
    B --> D[Isolation Forest<br/>0 to 100]
    C --> E((50 / 50))
    D --> E
    E --> F[Risk score,<br/>level and reason]
    F --> G[(MongoDB)]
    F -->|65 or more| H[Open alert]
    H --> I[WebSocket push<br/>to dashboards]
```

**1. Features.** Hour, weekend, bytes transferred, suspicious hour, high-risk action, sensitive resource, IP digit diversity and action type.

**2. Rules.** Points add up, capped at 100:

| Signal | Points |
|---|---:|
| Between 10 PM and 6 AM (UTC) | +30 |
| `DELETE`, `DOWNLOAD`, `EXECUTE` or `MODIFY` | +25 |
| Path under `/admin`, `/hr`, `/finance`, `/confidential` or `/secrets` | +20 |
| More than 100 MB moved | +15 |
| Weekend | +10 |

**3. Model.** An Isolation Forest (200 trees, 8% contamination) isolates unusual points with random splits: the fewer splits an event needs, the stranger it is. Its output is scaled to 0–100.

**4. Fusion.** `final = 0.5 × rules + 0.5 × model`

| Level | Score |
|---|---|
| 🔴 CRITICAL | 80 and above |
| 🟠 HIGH | 65 to 79 |
| 🟡 MEDIUM | 40 to 64 |
| 🟢 LOW | below 40 |

**A worked example**, the 2 AM download above:

```text
Rules    30 (hour) + 25 (download) + 20 (confidential) + 15 (980 MB)  =  90
Model                                                                 ≈  79
Final    0.5 × 90 + 0.5 × 79                                          ≈  84   CRITICAL
```

The reason text is assembled from the signals that fired. No language model is involved, so the same event always gets the same explanation, and nothing leaves your server.

## Architecture

```mermaid
flowchart TB
    subgraph Browser
        UI[React dashboard]
    end
    subgraph API[FastAPI server]
        AUTH[Login and roles]
        LOG[Log ingestion]
        ML[Scoring engine]
        WS[WebSocket hub]
    end
    DB[(MongoDB<br/>users, logs, alerts)]
    UI -->|REST with JWT| AUTH
    UI -->|REST with JWT| LOG
    LOG --> ML
    LOG --> DB
    AUTH --> DB
    LOG --> WS
    WS -->|live alerts| UI
```

```text
backend/
  app/api/          one file per route group, plus the WebSocket hub
  app/core/         settings, JWT and role checks
  app/db/           MongoDB client and request models
  app/ml/           scoring engine and the trained model
  scripts/          sample data and first training run
frontend/src/
  pages/            Login, Dashboard, Users, User detail, Alerts, Simulate
  components/       sidebar, gauge, badges, toasts, loading skeletons
  hooks/            sign-in state and polling
```

## Run it

You need **Python 3.11**, **Node 18+** and **MongoDB** running on port 27017.

**1. Backend**

```bash
cd backend
python3.11 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m scripts.seed_data       # once: 8 users, about 1,700 logs, sample alerts
uvicorn app.main:app --reload --port 8000
```

**2. Frontend**, in a second terminal

```bash
cd frontend
npm install
npm run dev
```

**3.** Open **http://localhost:3000** and sign in:

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Admin |
| `analyst` | `analyst123` | Employee |

Once both are installed, `./run.sh` starts them together.

### Settings

`backend/.env`:

| Variable | Default | Purpose |
|---|---|---|
| `MONGODB_URL` | `mongodb://localhost:27017` | Database address |
| `DATABASE_NAME` | `threatwatch` | Database name |
| `JWT_SECRET` | placeholder | Signs sessions. **Replace it anywhere but your own machine** |
| `JWT_EXPIRE_MINUTES` | `480` | Session length |

## Two-minute demo

1. Sign in as `admin` and keep the **dashboard** open in one tab.
2. In a second tab, open **Simulate**, choose **Mass Download at 2AM** and submit. It scores about 84.
3. Go back to the first tab: the alert has already arrived.
4. Submit **Sensitive File Read** and compare the two explanations.
5. On **Simulate**, press **Retrain Model** to refit on every stored log.
6. Sign in as `analyst`: the retrain panel is gone, and the API refuses the call with a 403.

Presets that use the current time can score differently through the day, because night hours add risk.

## API

Interactive docs are at `http://localhost:8000/docs`.

| Method | Path | What it does |
|---|---|---|
| `POST` | `/auth/login` | Returns a JWT |
| `POST` | `/log` | Scores and stores an event, and alerts if needed |
| `GET` | `/log/history/{user_id}` | A user's recent events |
| `GET` | `/users` | Users ranked by risk |
| `GET` | `/users/{user_id}` | One user and their recent trend |
| `GET` | `/alerts?status=open` | `open`, `acknowledged`, `resolved` or `all` |
| `PATCH` | `/alerts/{id}/ack` | Acknowledge an alert |
| `PATCH` | `/alerts/{id}/resolve` | Resolve an alert |
| `GET` | `/alerts/stats/summary` | Dashboard counters |
| `GET` | `/stats/timeline` | Average risk by hour of the day |
| `POST` | `/ml/retrain` | Retrain the model (admin) |
| `GET` | `/ml/status` | Model details (admin) |
| `WS` | `/ws/alerts` | Live alert stream |

```bash
curl -X POST http://localhost:8000/log \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"user_id":"u006","username":"dave.wilson","action":"DOWNLOAD",
       "resource":"/confidential/financial-records","ip_address":"10.0.0.99",
       "bytes_transferred":980000000,"timestamp":"2026-12-29T02:14:00+00:00"}'
```

## Known issues

| Symptom | Cause | Fix |
|---|---|---|
| Sign-in fails under `docker-compose` | The frontend container serves static files and does not forward `/api` | Put a proxy such as nginx in front |
| Retraining changes nothing until a restart | `/ml/retrain` and `/log` each hold their own copy of the model | Share one engine |

## Scope and limits

This is a prototype, and its data is synthetic.

- The model is trained on generated logs, so there is no measured accuracy on real incidents.
- A user's risk is the score of their **latest** event, so one normal action lowers it again.
- "Events (24h)" and the timeline currently cover all stored logs, not the last 24 hours.
- The threshold of 65 is fixed in code; `RISK_THRESHOLD` in `.env` is not read yet.
- Before any real use: replace the JWT secret and demo accounts, and require sign-in on the WebSocket, which is open today.

## Credits

Built by **Ansh Pachauri** ([@AnshPachauri](https://github.com/AnshPachauri)) and **Ridam** ([@CoderRdm](https://github.com/CoderRdm)).
