<div align="center">

# Zyrlo

### Hospital Intelligence OS

**AI-powered queue management, health records, and smart booking for India's hospitals**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![Python](https://img.shields.io/badge/Python-3.11-yellow?style=flat-square&logo=python)](https://python.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?style=flat-square&logo=supabase)](https://supabase.com)
[![License](https://img.shields.io/badge/License-Proprietary-red?style=flat-square)](LICENSE)

[Live Demo](#demo) · [Documentation](#documentation) · [API Reference](#api-reference) · [Contributing](#contributing)

---

*"Your turn, intelligently."*

</div>

---

## The Problem

India has **70,000 hospitals** running OPDs on paper tokens and shouting names. Patients arrive at 5 AM for a 9 AM token. Doctors have no patient history before consultations. A single emergency disrupts every appointment with zero automated communication. Staff spend entire shifts managing what a system should handle automatically.

Existing solutions — token dispensers, WhatsApp-based booking, hospital apps — all fail for the same reason: **they were built for the administration, not the patient**, and they require smartphones that most government hospital patients do not have.

Zyrlo fixes this.

---

## What Zyrlo Does

Zyrlo is a two-portal system — one for patients, one for hospitals — connected by a shared AI engine.

### Patient Portal
- **Book** appointments via WhatsApp, SMS, or the web app — no install required
- **Track** queue position live with AI-predicted wait time and confidence band
- **Check in** via OTP-verified WhatsApp reply or kiosk
- **Access** complete health card — conditions, prescriptions, lab reports — from any device
- **Receive** prescription PDFs on WhatsApp seconds after consultation ends

### Hospital Portal
**Doctor App**
- One-tap OPD check-in and away status with reason codes
- Pre-loaded patient health card before the patient enters — conditions, allergies, drug interaction warnings
- Prescription writer with CDSCO drug autocomplete and live interaction checks
- Scoped view — doctor sees only their own queue patients

**Clerk Dashboard**
- Live queue with Next / Skip / Emergency controls
- Walk-in registration with automatic surcharge
- Dual-PIN emergency override that promotes a patient to position 1
- Analytics: daily stats, audit log, notification history

---

## AI Features

All five AI features are served by a dedicated Python FastAPI microservice:

| Feature | Algorithm | Accuracy Target |
|---|---|---|
| Wait time predictor | XGBoost, trains on queue_metrics | ±10 min at 80% confidence |
| Smart slot ranker | Weighted scoring (wait 40% · preference 25% · efficiency 20% · reliability 15%) | Top 3 shown as recommended |
| No-show predictor | Logistic regression on patient history + slot time + distance | Reduces no-shows ~40% |
| Doctor disruption predictor | Historical disruption rate by hour/day | >40% probability triggers patient prewarning |
| Live ETA recalculator | Adaptive pace — uses today's actual data after 5 consultations | Updates on every queue event |

**Fallback design:** if the AI service is unreachable, every prediction falls back to a deterministic formula. The queue never stops because of a model failure.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Client Layer                          │
│   Patient PWA (mobile)    │    Hospital PWA (tablet)    │
│   WhatsApp Bot (Gupshup)  │    Clerk Dashboard          │
│   SMS Fallback (MSG91)    │    Doctor App               │
└────────────────┬────────────────────────────────────────┘
                 │ HTTPS + WebSocket
┌────────────────▼────────────────────────────────────────┐
│                  Next.js 14 (App Router)                 │
│   API Routes   │   React Frontend   │   Middleware       │
│   Auth Guards  │   Zustand Stores   │   JWT + Cookies    │
└──────┬─────────────────────┬────────────────────────────┘
       │                     │ HTTP (2s timeout + fallback)
┌──────▼──────┐   ┌──────────▼────────────────────────────┐
│  Supabase   │   │        Python FastAPI AI Service       │
│ PostgreSQL  │   │  XGBoost · scikit-learn · Pandas       │
│    + RLS    │   │  Wait · Slots · NoShow · ETA · Risk    │
└─────────────┘   └───────────────────────────────────────┘
┌─────────────┐   ┌───────────────────────────────────────┐
│    Redis    │   │           External Services            │
│  (Upstash)  │   │  Gupshup WhatsApp · MSG91 SMS         │
│ OTP · Cache │   │  Razorpay Payments · Google Vision     │
│ Pub/Sub     │   │  Cloudflare R2 Storage · Sentry        │
└─────────────┘   └───────────────────────────────────────┘
```

---

## Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, TypeScript strict) |
| Styling | Tailwind CSS + CSS variables |
| State | Zustand + React Query |
| Real-time | Socket.io client |
| Fonts | Space Grotesk (display) + DM Sans (body) |

### Backend
| Layer | Technology |
|---|---|
| API | Next.js API routes + Express patterns |
| Database | PostgreSQL via Supabase (+ Row Level Security) |
| Cache / OTP | Redis via Upstash (@upstash/redis REST) |
| Real-time | Socket.io with Redis pub/sub adapter (ioredis) |
| Auth | JWT in httpOnly cookies + OTP via MSG91 |
| File storage | Cloudflare R2 |

### AI Microservice
| Layer | Technology |
|---|---|
| Framework | Python FastAPI + Uvicorn |
| ML models | XGBoost, scikit-learn (LogisticRegression) |
| Data | Pandas + NumPy |
| Scheduling | APScheduler (weekly model retraining) |
| Persistence | joblib model serialization |

### Infrastructure
| Purpose | Service |
|---|---|
| Hosting | Hetzner VPS (CX21, ~₹800/mo) |
| CI/CD | GitHub Actions → Docker → SSH deploy |
| Monitoring | Grafana Cloud + Prometheus |
| Error tracking | Sentry |
| Payments | Razorpay (UPI links in WhatsApp) |
| OCR | Google Vision API |

---

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- A [Supabase](https://supabase.com) project
- An [Upstash](https://upstash.com) Redis database

### 1. Clone and install

```bash
git clone https://github.com/your-org/zyrlo.git
cd zyrlo
npm install
```

### 2. Environment variables

```bash
cp .env.local.example .env.local
```

Minimum required for local dev:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

REDIS_URL=https://your-db.upstash.io
REDIS_TOKEN=your-rest-token
SOCKET_REDIS_URL=rediss://default:password@your-db.upstash.io:6379

JWT_SECRET=any-random-string-minimum-32-chars
NODE_ENV=development
STAFF_BYPASS_OTP=123456
```

### 3. Database setup

Run these SQL files in your Supabase SQL Editor **in order**:

```
schema.sql
src/lib/staff.sql
src/lib/queue-functions.sql
```

### 4. Start the AI service

```bash
cd ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 5. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Demo credentials

| Role | Credentials |
|---|---|
| Patient | Any mobile number · OTP: `123456` |
| Doctor | Facility: `HOSP-001` · Staff ID: `DOC-0042` · OTP: `123456` |
| Clerk | Facility: `HOSP-001` · Staff ID: `OPR-0003` · OTP: `123456` |
| Emergency PIN | `1234` |

---

## Project Structure

```
zyrlo/
├── src/
│   ├── app/                          # Next.js App Router pages
│   │   ├── page.tsx                  # Splash / role selector
│   │   ├── patient/
│   │   │   ├── onboard/              # Mobile + OTP + profile
│   │   │   ├── home/                 # Dashboard + active token
│   │   │   ├── book/                 # AI-powered slot booking
│   │   │   ├── track/                # Live queue tracking
│   │   │   └── records/              # Health card + prescriptions
│   │   ├── hospital/
│   │   │   ├── onboard/              # Facility code + staff ID + OTP
│   │   │   ├── doctor/               # Doctor app + patient health card
│   │   │   └── clerk/                # Queue dashboard + analytics
│   │   └── api/
│   │       ├── auth/                 # Patient + hospital auth endpoints
│   │       ├── tokens/               # Book, checkin, skip, emergency
│   │       ├── queue/                # Advance, get queue, available slots
│   │       ├── doctors/              # Status management
│   │       ├── prescriptions/        # Write + PDF + deliver
│   │       ├── lab-reports/          # Upload + OCR + store
│   │       ├── audit/                # Hash chain log
│   │       └── health/               # System health check
│   ├── lib/
│   │   ├── supabase.ts               # DB client + typed query helpers
│   │   ├── redis.ts                  # OTP, rate limiting, queue cache
│   │   ├── jwt.ts                    # Sign + verify + cookie helpers
│   │   ├── audit.ts                  # SHA-256 hash chain audit log
│   │   ├── authGuard.ts              # Route protection by role
│   │   ├── otp.ts                    # MSG91 + dev fallback
│   │   ├── queueEngine.ts            # All queue state transitions
│   │   ├── aiService.ts              # AI microservice client + fallbacks
│   │   ├── drugInteractions.ts       # Client-side interaction rules
│   │   ├── socketServer.ts           # Socket.io + Redis adapter
│   │   ├── jobs.ts                   # Background scheduled jobs
│   │   └── schema.sql                # Full PostgreSQL schema
│   ├── components/
│   │   ├── ui/                       # Toast, OTPInput, StatusDot, Spinner
│   │   └── shared/                   # TokenCard, QueueRow, EmergencyModal
│   ├── store/
│   │   ├── queueStore.ts             # Real-time queue state (Zustand)
│   │   └── authStore.ts              # Auth state for both portals
│   ├── hooks/
│   │   └── useQueueSocket.ts         # WebSocket + store sync hook
│   └── types/
│       └── index.ts                  # All interfaces, enums, Zod schemas
│
├── ai-service/                       # Python FastAPI AI microservice
│   ├── main.py                       # App + all endpoints
│   ├── models/
│   │   ├── wait_predictor.py         # XGBoost wait time model
│   │   ├── slot_ranker.py            # Weighted slot scoring
│   │   ├── noshow_predictor.py       # Logistic regression no-show
│   │   ├── disruption_predictor.py   # Doctor availability risk
│   │   └── eta_calculator.py         # Live ETA for all tokens
│   ├── training/
│   │   ├── feature_engineering.py    # Data prep for all models
│   │   └── train_all.py              # Weekly retraining script
│   ├── schemas/                      # Pydantic request + response models
│   ├── requirements.txt
│   └── Dockerfile
│
├── public/
│   ├── manifest.json                 # PWA manifest
│   └── sw.js                         # Service worker (offline support)
│
├── schema.sql                        # Main DB schema (run first)
├── .env.local.example                # All required env vars
├── docker-compose.yml                # Full stack local dev
└── .github/workflows/deploy.yml      # CI/CD pipeline
```

---

## API Reference

### Authentication

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/auth/patient/send-otp` | POST | None | Send OTP to patient mobile |
| `/api/auth/patient/verify` | POST | None | Verify OTP, return JWT cookie |
| `/api/auth/hospital/send-otp` | POST | None | Send OTP to staff registered mobile |
| `/api/auth/hospital/verify` | POST | None | Verify OTP, return role-scoped JWT |
| `/api/auth/me` | GET | Any JWT | Return current user from cookie |
| `/api/auth/me` | POST | Any JWT | Logout — clears cookie |

### Queue Management

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/tokens/book` | POST | Patient | Book a slot, triggers AI wait prediction |
| `/api/tokens/[id]` | GET | Patient/Hospital | Token detail with patient + doctor |
| `/api/tokens/[id]/checkin` | POST | Patient | OTP-verified physical check-in |
| `/api/tokens/[id]/skip` | PATCH | Clerk | Mark no-show, trigger rebook notification |
| `/api/tokens/[id]/emergency` | POST | Clerk | Dual-PIN emergency flag, promote to top |
| `/api/queue/advance` | PATCH | Clerk | Advance queue: inside→done, called→inside, waiting→called |
| `/api/queue/[doctorId]` | GET | Hospital | Full queue with patient details + ETAs |
| `/api/queue/[doctorId]/available-slots` | GET | Any | AI-ranked available slots for booking |
| `/api/doctors/[id]/status` | PATCH | Doctor | Update OPD status with reason codes |

### Health Records

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/prescriptions` | POST | Doctor | Write prescription, generate PDF, deliver |
| `/api/prescriptions/patient/[id]` | GET | Patient | All prescriptions for patient |
| `/api/lab-reports/upload` | POST | Patient/Doctor | Upload image, run OCR, extract values |
| `/api/health-conditions` | POST | Doctor | Add condition to patient record |

### System

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/health` | GET | None | Database, Redis, AI service status |
| `/api/audit/[facilityId]` | GET | Admin | Paginated audit log with hash verification |

---

## Security

### Authentication layers
- **Patient:** Mobile OTP (6-digit, 5-min expiry) → JWT in httpOnly cookie (7 days)
- **Hospital staff:** Hospital code + Staff ID + OTP → Role-scoped JWT (12 hours)
- **Rate limiting:** 3 OTP sends/hour per mobile · 5 verify attempts/15 min → lockout
- **New device:** Hospital staff logging in from new device triggers admin notification

### Data protection
- All tokens stored in httpOnly, Secure, SameSite=Lax cookies — never localStorage
- Patient mobile numbers stored as SHA-256 hashes in audit log — never plaintext
- All PII encrypted at rest (AES-256) in production
- DPDP Act 2023 compliant consent management

### Audit trail
Every write operation produces an audit log entry with:
- Timestamp (millisecond precision)
- Staff ID or patient mobile hash
- Action type from a fixed enum
- SHA-256 hash chain: `current_hash = SHA256(prev_hash + entry_data)`
- IP address

The chain is verified hourly. Any tampered entry breaks the chain and triggers an alert.

### Emergency system
- Patient cannot self-declare emergency — hospital staff only
- Floor staff initiates → requires operator PIN confirmation (4-digit, bcrypt hashed)
- Both staff IDs logged with reason code
- Doctor receives immediate alert with patient health card pre-loaded

---

## Deployment

### Docker

```bash
# Build and start all services
docker-compose up -d

# Services:
#   zyrlo-app    → Next.js on :3000
#   ai-service   → FastAPI on :8000
#   nginx        → Reverse proxy on :80/:443
```

### CI/CD

Push to `main` → GitHub Actions:
1. TypeScript type check
2. ESLint
3. Jest unit tests
4. Docker multi-stage build
5. Push to GitHub Container Registry
6. SSH deploy to Hetzner VPS
7. Health check — rollback if `/api/health` fails

### Environment tiers

| Variable | Development | Production |
|---|---|---|
| `NODE_ENV` | `development` | `production` |
| `STAFF_BYPASS_OTP` | `123456` | **not set** |
| OTP delivery | Console log | MSG91 SMS |
| Cookie `Secure` | false | true |
| AI service | `localhost:8000` | Internal Docker network |

---

## Roadmap

### Phase 1 — Core (current)
- [x] Queue management engine with state machine
- [x] OTP auth for both portals
- [x] Real-time WebSocket queue updates
- [x] AI wait prediction + slot ranking
- [x] SHA-256 tamper-proof audit log
- [ ] Full frontend (patient + hospital portals)
- [ ] WhatsApp bot + SMS notifications
- [ ] Razorpay payment integration

### Phase 2 — Health Records
- [ ] ABDM/ABHA health ID integration
- [ ] DICOM X-ray viewer
- [ ] Secure record sharing via time-limited links
- [ ] Lab report OCR (Google Vision)
- [ ] Zyrlo Price — transparent hospital billing

### Phase 3 — Expand
- [ ] Zyrlo Consult — async telemedicine
- [ ] Zyrlo Lab — home sample collection
- [ ] Government office vertical (tehsil, RTO, ration)
- [ ] International pilot (Nigeria, Bangladesh)

### Phase 4 — Intelligence
- [ ] Zyrlo Opinion — AI second opinion engine
- [ ] Zyrlo Insights — population health analytics for CMO/NHM
- [ ] NHCX insurance integration

---

## Contributing

Zyrlo is currently in private development. If you are interested in contributing or partnering, reach out at the contact below.

---

## License

Proprietary. All rights reserved. © 2026 Zyrlo Health Technologies Private Limited.

---

## Contact

**Vaibhav Jain** — Founder  
Talegaon Dabhade, Maharashtra, India  
📧 hello@zyrlo.com  
🌐 zyrlo.com

---

<div align="center">

Built for the 70% of India that uses government hospitals.  
*Where the problem is worst and no one else is looking.*

</div>
