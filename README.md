# Krishi Mitra (कृषि मित्र) – AI-Based Crop Recommendation System

Krishi Mitra is a full-stack agricultural decision-support application built for Indian farmers. It combines browser geolocation, live weather data, global soil data, reverse geocoding, and Google Gemini AI to deliver tailored crop recommendations, weather metrics, personalized farm advisories, and SMS-style agricultural guidance.

---

## Features

- **Location-Aware Crop Recommendations (`/` & `/crop-guide`)**: Uses browser geolocation and Google Gemini (`gemini-3.5-flash-lite`) to recommend 5 suitable crops with lifecycle duration, water needs, NPK fertilizer advice, pest guidance, expected yield range, and sustainability notes.
- **Full Environmental Data Pipeline (`GET /recommendation`)**: Integrates OpenStreetMap Nominatim (reverse geocoding), Open-Meteo (hourly/daily weather), and ISRIC SoilGrids v2.0 (soil properties & classification).
- **Live Weather Dashboard (`/weather`)**: Displays real-time temperature, humidity, wind speed, topsoil moisture, and rainfall from Open-Meteo.
- **Personalized Farm Advisory (`/advisory`)**: Collects farmer profile, land size, soil type, irrigation source, crop history, and inputs; persists submissions and generates tailored Gemini agricultural advice.
- **SMS Support – Safe Dry-Run Mode (`/sms-support`)**: Generates concise AI-powered agricultural replies to farmer SMS queries and stores submissions on the backend without sending paid SMS unless an SMS gateway is configured.
- **Contact Form (`/contact`)** & **Impact Page (`/impact`)**: Stores outreach inquiries locally on the backend (no false email-sent claims when SMTP is unconfigured) and showcases agricultural impact initiatives.

---

## Technology Stack

- **Frontend**: React 19, Vite 7, React Router DOM 7, Tailwind CSS 3, ESLint 10
- **Backend**: Node.js (`>=22.0.0`), Express 5, Axios, CORS, dotenv, `@google/generative-ai`
- **External APIs**: Google Gemini API, Open-Meteo Weather API, ISRIC SoilGrids v2.0 API, OpenStreetMap Nominatim API
- **Storage**: Local atomic JSON file store (`backend/data/`)

---

## Local Setup & Development

### 1. Prerequisites
- Node.js `>=22.0.0` and npm

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env` and set your `GEMINI_API_KEY`.

Start the backend server:
```bash
npm start        # runs node server.js on http://localhost:3000
# or
npm run dev      # runs node --watch server.js
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```
*(Optional)* Copy `frontend/.env.example` to `frontend/.env` if you want to override `VITE_API_BASE_URL` (defaults to `/api`, which proxies to `http://localhost:3000` in [vite.config.js](frontend/vite.config.js)).

Start the Vite dev server:
```bash
npm run dev      # serves http://localhost:5173/
```

### 4. Lint & Production Build (Frontend)
```bash
cd frontend
npm run lint
npm run build
```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Google Gemini API key for crop recommendations, advisory, and SMS AI replies |
| `PORT` | No | Server port (defaults to `3000`) |
| `NODE_ENV` | Production | Set to `production` when deployed |
| `CORS_ORIGIN` | Production | Comma-separated allowed frontend origin(s), e.g. `https://your-app.vercel.app` (wildcards `*` are rejected in production) |
| `DATA_DIR` | Optional | Directory path for JSON storage (defaults to `backend/data/`) |
| `TOMORROWIO_API_KEY` | Optional | Optional long-range forecast key (app gracefully skips if unset) |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | Optional | Reserved for future SMTP email delivery |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | Optional | Reserved for live SMS gateway dispatch |

### Frontend (`frontend/.env`)
| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | Production | Public backend URL (e.g., `https://your-backend.onrender.com`). Defaults to `/api` for Vite dev proxy. |

---

## API Endpoint Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check (`200 OK`) |
| `GET` | `/weather?lat=...&lon=...` | Live Open-Meteo weather metrics |
| `GET` | `/test-recommendation?lat=...&lon=...` | Gemini-powered 5-crop recommendation JSON (rate-limited) |
| `GET` | `/recommendation?lat=...&lon=...` | Full Nominatim + Open-Meteo + SoilGrids + Gemini recommendation (rate-limited) |
| `POST` | `/advisory` | Validates & saves advisory submission + generates AI advice (rate-limited) |
| `POST` | `/contact` | Validates & saves contact inquiry locally (rate-limited) |
| `GET` | `/sms/status` | Returns `{ smsGatewayConfigured }` without exposing PII |
| `POST` | `/sms` | Validates & saves SMS query + generates AI reply in dry-run mode (rate-limited) |
| `GET` | `/advisory`, `/sms` | Returns `403` (blocked without authentication to protect farmer PII) |

---

## Separate Deployment Instructions

### Backend (Render / Railway / VPS)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**: `NODE_ENV=production`, `GEMINI_API_KEY`, `CORS_ORIGIN=<frontend-url>` (and `DATA_DIR` if using a persistent disk)

### Frontend (Vercel / Netlify / Render Static Site)
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `frontend/dist`
- **Environment Variable**: `VITE_API_BASE_URL=<backend-public-url>`
- **SPA Routing**: Included via [frontend/public/_redirects](frontend/public/_redirects) and [frontend/vercel.json](frontend/vercel.json) so direct visits/refreshes on `/crop-guide`, `/advisory`, `/weather`, etc. resolve to `index.html`.

---

## Persistent Storage Warning

Submitted Advisory, Contact, and SMS records are stored as JSON files inside `backend/data/` (`advisories.json`, `contacts.json`, `sms.json`). On platforms with **ephemeral filesystems** (such as Render's free tier), local files are wiped on redeploys or restarts. For production persistence without migrating to a database:
- Attach a **Render Persistent Disk** to your backend service and set `DATA_DIR` to the mounted disk path (keeping a single backend instance).
