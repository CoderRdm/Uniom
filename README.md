# 🛡️ ThreatWatch — AI Insider Threat Early Warning System
### Complete Project · Sessions 1 + 2 Merged

---

## 📁 COMPLETE FOLDER STRUCTURE

```
threatwatch/
├── run.sh                          ← one-command local startup
├── docker-compose.yml              ← Docker alternative
│
├── backend/
│   ├── .env                        ← config (ready to use)
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                 ← FastAPI app entry point
│   │   ├── api/
│   │   │   ├── auth.py             ← POST /auth/login
│   │   │   ├── logs.py             ← POST /log (ingest + score + alert)
│   │   │   ├── users.py            ← GET /users, GET /users/{id}
│   │   │   ├── alerts.py           ← GET /alerts, PATCH ack/resolve
│   │   │   ├── stats.py            ← GET /stats/timeline
│   │   │   ├── ml.py               ← POST /ml/retrain (admin)
│   │   │   └── websocket.py        ← WS /ws/alerts (real-time push)
│   │   ├── core/
│   │   │   ├── auth.py             ← JWT create/verify
│   │   │   └── config.py           ← settings from .env
│   │   ├── db/
│   │   │   ├── database.py         ← Motor async MongoDB client
│   │   │   └── schemas.py          ← Pydantic models
│   │   └── ml/
│   │       └── ml_engine.py        ← Isolation Forest + rule hybrid
│   └── scripts/
│       └── seed_data.py            ← generate data + train model
│
└── frontend/
    ├── Dockerfile
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx                 ← routes + auth guard
        ├── main.jsx
        ├── index.css               ← dark cyber theme
        ├── components/
        │   ├── Sidebar.jsx         ← navigation
        │   ├── RiskBadge.jsx       ← CRITICAL/HIGH/MEDIUM/LOW badge
        │   ├── ScoreGauge.jsx      ← circular SVG score ring
        │   ├── StatCard.jsx        ← dashboard stat card
        │   ├── Skeleton.jsx        ← shimmer loading placeholders
        │   └── ToastNotification.jsx ← live WebSocket alert toasts
        ├── hooks/
        │   ├── useAuth.jsx         ← login/logout context
        │   └── usePolling.js       ← auto-refresh hook
        ├── utils/
        │   ├── api.js              ← Axios + JWT interceptors
        │   └── risk.js             ← risk level helpers
        └── pages/
            ├── LoginPage.jsx
            ├── DashboardPage.jsx   ← overview + 24h chart + live alerts
            ├── UsersPage.jsx       ← user risk table + filters
            ├── UserDetailPage.jsx  ← per-user trend + activity log
            ├── AlertsPage.jsx      ← alert management (ACK/Resolve)
            └── SimulatePage.jsx    ← live log injection demo
```

---

## 🚀 HOW TO RUN ON YOUR PC — STEP BY STEP

### Prerequisites — Install These First

| Tool | Download | Check if installed |
|------|----------|--------------------|
| Python 3.10+ | https://python.org/downloads | `python --version` |
| Node.js 18+ | https://nodejs.org | `node --version` |
| MongoDB 7 | https://www.mongodb.com/try/download/community | `mongod --version` |
| Git (optional) | https://git-scm.com | `git --version` |

---

### OPTION A — Run Locally (Recommended for development)

Open **3 separate terminal windows**.

---

#### TERMINAL 1 — Start MongoDB

**Windows:**
```
"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath C:\data\db
```
*(Create the folder `C:\data\db` first if it doesn't exist)*

**Mac:**
```bash
brew services start mongodb-community
# OR
mongod --config /usr/local/etc/mongod.conf
```

**Linux:**
```bash
sudo systemctl start mongod
# OR
mongod --dbpath /var/lib/mongodb
```

You should see: `"Waiting for connections on port 27017"`

---

#### TERMINAL 2 — Backend Setup & Run

```bash
# 1. Go into the backend folder
cd threatwatch/backend

# 2. Create a Python virtual environment
python -m venv venv

# 3. Activate it
#    Windows:
venv\Scripts\activate
#    Mac/Linux:
source venv/bin/activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. Seed the database + train the ML model  ← RUN ONCE ONLY
python -m scripts.seed_data

# You should see:
#   🌱 Seeding users...        ✅ 8 users created
#   🌱 Generating synthetic logs... ✅ ~1800 logs inserted
#   🌱 Generating sample alerts...  ✅ N alerts created
#   🤖 Training Isolation Forest model... ✅ Model trained
#   ✅ Seed complete!

# 6. Start the API server
uvicorn app.main:app --reload --port 8000
```

You should see: `Uvicorn running on http://0.0.0.0:8000`

> **Test it:** Open http://localhost:8000/docs in your browser — you should see the Swagger API docs.

---

#### TERMINAL 3 — Frontend Setup & Run

```bash
# 1. Go into the frontend folder
cd threatwatch/frontend

# 2. Install Node packages
npm install

# 3. Start the dev server
npm run dev
```

You should see: `Local: http://localhost:3000`

> **Open:** http://localhost:3000 in your browser

---

#### Login Credentials

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | Admin (can retrain model) |
| `analyst` | `analyst123` | Employee |

---

### OPTION B — Run with Docker (one command)

Requires Docker Desktop: https://www.docker.com/products/docker-desktop/

```bash
cd threatwatch

# Build and start everything
docker-compose up --build

# First time only — seed the database (in a new terminal)
docker exec threatwatch-backend python -m scripts.seed_data

# Open browser
# http://localhost:3000  → Dashboard
# http://localhost:8000/docs → API
```

To stop:
```bash
docker-compose down
```

---

## 🧪 HOW TO DEMO THE PROJECT

### 1. Basic Demo Flow

1. Open http://localhost:3000 and login as `admin`
2. You land on the **Dashboard** — see stat cards, top risk users, 24h chart
3. Click **Users** in sidebar → see all 8 users sorted by risk score
4. Click any user → see their risk gauge, anomaly flags, score trend chart, activity log
5. Click **Alerts** → see open alerts, click ACK or RESOLVE buttons
6. Click **Simulate** → this is your live demo tool

### 2. Live Demo — Trigger an Alert in Real Time

1. Go to **Simulate** page
2. Click the preset **"🚨 Mass Download at 2AM"**
3. Click **SUBMIT LOG**
4. Watch the risk score appear instantly (should be 70-95)
5. Switch to **Alerts** tab — a new alert appears
6. Switch to **Dashboard** — alert count incremented, toast notification appears (if WebSocket connected)

### 3. Show the AI Explanation

After submitting any log, the response shows:

```
🤖 AI Explanation: HIGH risk score 78/100.
Triggered by: activity at suspicious hour (02:00);
high-risk action type detected; access to sensitive resource.
Rule score: 75, ML anomaly score: 81.
```

This is your **GenAI Explainability** feature — great for judges!

### 4. Admin Feature — Retrain Model

1. Login as `admin`
2. Go to **Simulate** page
3. Scroll down to the **"Retrain Model"** button (admin only)
4. Click it → ML model retrains on all current logs
5. Shows: `"Model retrained on N samples"`

---

## 🔌 API ENDPOINTS REFERENCE

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | Get JWT token |
| POST | `/log` | Ingest activity log + get risk score |
| GET | `/users` | List all users with risk scores |
| GET | `/users/{id}` | Single user + activity trend |
| GET | `/alerts` | List alerts (filter by status) |
| PATCH | `/alerts/{id}/ack` | Acknowledge alert |
| PATCH | `/alerts/{id}/resolve` | Resolve alert |
| GET | `/stats/timeline` | 24h hourly risk chart data |
| POST | `/ml/retrain` | Retrain ML model (admin) |
| GET | `/ml/status` | Model info |
| WS | `/ws/alerts` | WebSocket for live alert push |
| GET | `/health` | Health check |

Full interactive docs: http://localhost:8000/docs

---

## 🐛 TROUBLESHOOTING

### "Connection refused" on MongoDB
```bash
# Check if MongoDB is running
mongod --version        # should print version
# Mac: brew services list | grep mongodb
# Linux: sudo systemctl status mongod
```

### "Module not found" errors in Python
```bash
# Make sure venv is activated (you should see (venv) in terminal)
source venv/bin/activate   # Mac/Linux
venv\Scripts\activate      # Windows
pip install -r requirements.txt
```

### Frontend shows blank page / API errors
```bash
# Make sure backend is running on port 8000
curl http://localhost:8000/health
# Should return: {"status":"ok","service":"ThreatWatch API v2"}
```

### "Model not found — running rule-only mode"
```bash
# You forgot to run seed_data. Go to backend folder and run:
python -m scripts.seed_data
```

### Port already in use
```bash
# Kill process on port 8000
lsof -i :8000 | grep LISTEN | awk '{print $2}' | xargs kill  # Mac/Linux
# Windows: netstat -ano | findstr :8000  → then taskkill /PID <pid> /F
```

### npm install fails
```bash
# Try clearing cache
npm cache clean --force
npm install
```

---

## 📊 WHAT THE JUDGES WILL SEE

| Feature | Where to Show |
|---------|--------------|
| ML anomaly detection (Isolation Forest) | Simulate → submit a log → show score |
| Rule-based hybrid scoring | Show the AI explanation text |
| Real-time alerts (WebSocket) | Submit high-risk log → watch toast appear |
| User risk profiles | Users page → click a user |
| 24h risk timeline chart | Dashboard bottom section |
| Alert lifecycle management | Alerts page → ACK → Resolve |
| Role-based access | Login as admin vs analyst |
| Model retrain on demand | Simulate page (admin) |
| Dark cyber UI | First impression on login |

---

## ⚡ QUICK COMMANDS CHEAT SHEET

```bash
# Start everything (after first-time setup)
cd threatwatch
# Terminal 1: mongod
# Terminal 2:
cd backend && source venv/bin/activate && uvicorn app.main:app --reload --port 8000
# Terminal 3:
cd frontend && npm run dev

# Re-seed database (if you want fresh data)
cd backend && python -m scripts.seed_data

# Docker (if you prefer)
docker-compose up --build
docker exec threatwatch-backend python -m scripts.seed_data
```
