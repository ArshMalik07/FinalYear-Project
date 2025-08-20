# Hospital Management System (AI-Enabled)

A full-stack HMS with Flask + MongoDB backend, React + Tailwind frontend, and basic AI features (symptom checker, report analyzer).

## Tech Stack
- Backend: Flask, PyMongo, JWT, Pydantic
- Database: MongoDB
- Frontend: React (Vite), TailwindCSS, Redux Toolkit, React Router
- AI: scikit-learn (symptom classifier), simple report summarizer

## Quick Start (Windows PowerShell)

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB running locally (mongodb://localhost:27017)

### Backend
1. Create virtual env and install deps
```
cd backend
python -m venv .venv
. .venv/Scripts/Activate.ps1
pip install -r requirements.txt
```
2. Set environment variables
```
$env:ENVIRONMENT="development"
$env:SECRET_KEY="change_this_secret"
$env:JWT_SECRET_KEY="change_this_jwt_secret"
$env:MONGO_URI="mongodb://localhost:27017/hms_db"
$env:CORS_ORIGINS="http://localhost:5173,http://localhost:3000"
```
3. Run API
```
python app.py
```
API runs at http://localhost:8000

### Frontend
```
cd ../frontend
npm install
npm run dev
```
Frontend runs at http://localhost:5173

Create `frontend/.env` if needed:
```
VITE_API_BASE=http://localhost:8000/api
```

## Default API Routes (sample)
- Auth: `POST /api/auth/register`, `POST /api/auth/login`
- Patient: `GET/PUT /api/patient/me`, `POST/GET /api/patient/appointments`, `GET /api/patient/prescriptions`, `GET /api/patient/billing`
- Doctor: `GET /api/doctor/appointments`, `PUT /api/doctor/appointments/:id/status`, `POST /api/doctor/prescriptions`
- Store: `POST/GET /api/store/medicines`, `PUT /api/store/medicines/:id`, `POST /api/store/billing`
- Diagnostic: `POST /api/diagnostic/reports`, `GET /api/diagnostic/reports/:patientId`
- Admin: `GET /api/admin/stats`, `GET /api/admin/users`, `PUT /api/admin/users/:id/status`
- AI: `POST /api/ai/symptom-check`, `POST /api/ai/report-analyze`

All protected routes require `Authorization: Bearer <JWT>` header post-login.

## MongoDB Collections (Schemas)
- `users`: { fullName, email, passwordHash, role, isActive, profile, createdAt }
- `appointments`: { patientId(ObjectId), doctorId(ObjectId), scheduleAt(Date), status, notes, createdAt }
- `prescriptions`: { patientId(ObjectId), doctorId(ObjectId), diagnosis, medicines[], advice, createdAt }
- `medicines`: { name, sku, price(Number), quantity(Number), expiry(String), createdAt, updatedAt }
- `reports`: { patientId(ObjectId), title, content, tags[], createdAt }
- `billing`: { patientId(ObjectId), items[], total(Number), createdAt }

## Production Notes
- Replace demo AI datasets with real models and guardrails
- Add request validation using Pydantic models and service layer
- Add logging, rate-limiting, and error handling middleware
- Use Docker and reverse proxy (e.g., Nginx) for deployment

## License
MIT 