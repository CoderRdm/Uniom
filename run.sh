#!/bin/bash
# ThreatWatch — one-command local dev startup
# Usage: chmod +x run.sh && ./run.sh

set -e
echo "🛡️  Starting ThreatWatch..."

# Backend
cd backend
source venv/bin/activate 2>/dev/null || true
uvicorn app.main:app --reload --port 8000 &
BACKEND_PID=$!
echo "✅ Backend → http://localhost:8000  (PID $BACKEND_PID)"

# Frontend
cd ../frontend
npm run dev &
FRONTEND_PID=$!
echo "✅ Frontend → http://localhost:3000 (PID $FRONTEND_PID)"

echo ""
echo "📌 Dashboard: http://localhost:3000"
echo "📌 API Docs:  http://localhost:8000/docs"
echo "📌 Login:     admin / admin123"
echo ""
echo "Press Ctrl+C to stop"
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" INT
wait
