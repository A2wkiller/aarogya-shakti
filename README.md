# Aarogya Shakti

A two-sided OPD queue app: patients book and track a token, the hospital desk runs the queue, and the doctor sees who is next. One API serves both.

This is a working prototype, not a deployed product. Everything below is what the code actually does, and the "What is not built yet" section lists the gaps rather than leaving them to be discovered.

```
app/    React + Vite, phone sized
        patient: mobile + code -> book a slot -> live position -> records
        hospital: hospital code + staff ID + code -> doctor app or clerk board

server/ Next.js API, 13 routes
        cookie sessions, one-time codes, queue state, emergency override
        store: in-memory (demo) or Postgres via Supabase
```

## Run it

Two terminals, no accounts or API keys needed.

```bash
# 1. API on http://localhost:3000
cd server
npm install
cp .env.example .env.local     # optional, the defaults are fine for a local demo
npm run dev

# 2. App on http://localhost:5173
npm install
npm run dev
```

The app calls `/api` and Vite forwards that to the API on port 3000, so the session cookie stays first-party.

### Demo sign-in

The API runs in demo mode by default (`AAROGYA_DEMO_MODE=true`). No SMS is sent: the one-time code comes back in the response and is shown on screen.

| Who | Enter | Code |
| --- | --- | --- |
| Patient | any 10-digit mobile | shown on screen |
| Doctor | `HOSP-001` + `DOC-0042` | shown on screen |
| Clerk | `HOSP-001` + `OPR-0003` | shown on screen |
| Emergency override | clerk board, PIN `1234` | demo only |

Demo data lives in `server/src/lib/store/memory.ts` (one hospital, two doctors, three patients, three tokens) and resets when the API restarts.

## What works

- One-time codes with a 5 minute expiry, a 60 second resend cooldown, three sends per hour, and a lock after five wrong attempts.
- Sessions are signed JWTs in an httpOnly, SameSite=Lax cookie. The secret is required; there is no hardcoded fallback.
- Role checks on every route: a patient cannot read the queue or move it, a doctor can only change their own status, only a clerk can skip a token or flag an emergency.
- Queue actions are written to the store, not to React state. "Send next in" moves inside to done, called to inside, and the next waiting token to called, in one call.
- Emergency override checks the PIN on the server. The browser never compares it.
- Booking, the patient's own tokens and the health card all read from the API. A patient with no history gets empty lists, not invented ones.
- 25 API tests cover the auth and queue rules, and CI runs them with a type check and a build on both halves.

## What is not built yet

- **No SMS provider.** Outside demo mode `/api/auth/otp/request` returns 501 rather than pretending to send. Wire a provider (MSG91, Gupshup, Twilio) in `server/src/lib/otp.ts` where the code is generated.
- **No payments.** The booking screen says so. Nothing is charged.
- **Prescriptions are not saved.** The doctor screen composes them and shows them on screen only; there is no write endpoint yet.
- **The Postgres adapter is written but unverified.** `server/src/lib/store/supabase.ts` implements the same store contract as the memory adapter against `server/schema.sql`, but it has not been run against a live Supabase project. Run it once before trusting it.
- **No notifications, no realtime.** The queue polls every 15 seconds.
- **No edge rate limiting.** Cooldowns are per code request, not per IP.

## API

| Method | Path | Who | What |
| --- | --- | --- | --- |
| GET | `/api/health` | anyone | status, store in use, demo mode |
| POST | `/api/auth/otp/request` | anyone | issue a code for a mobile, or for a hospital and staff ID |
| POST | `/api/auth/otp/verify` | anyone | patient code to session cookie |
| POST | `/api/auth/staff/login` | anyone | staff code to role-scoped session |
| GET | `/api/auth/me` | signed in | current session |
| POST | `/api/auth/logout` | signed in | clear the cookie |
| GET | `/api/doctors` | signed in | booking directory with OPD status |
| GET | `/api/queue/tokens` | clerk, doctor | live queue, emergencies first |
| POST | `/api/queue/tokens` | clerk | register a walk-in |
| PATCH | `/api/queue/tokens/:id` | clerk | change a token status |
| POST | `/api/queue/tokens/:id/emergency` | clerk | PIN checked server side, promotes to front |
| PATCH | `/api/queue/advance` | clerk | send the next patient in |
| PATCH | `/api/doctors/:id/status` | doctor | own OPD status |
| POST | `/api/tokens/book` | patient | book a slot |
| GET | `/api/tokens/book` | patient | own tokens |
| GET | `/api/patients/me/records` | patient | own conditions and prescriptions |
| GET | `/api/patients/:id/records` | doctor, clerk | health card for a patient in the facility |

## Tests

```bash
cd server
npm test            # 25 tests, no network, in-memory store
npx tsc --noEmit
npm run build
```

## Using Postgres instead of the demo store

1. Run `server/schema.sql` in the Supabase SQL editor. It creates the tables, the `claim_token_number` and `advance_queue` functions, and enables Row Level Security on every table with no permissive policy, so the anon key can read nothing.
2. Set `AAROGYA_STORE=supabase`, `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. The API uses the service-role key, which bypasses RLS by design; authorisation happens in the route handlers.

## Going past demo mode

Set `AAROGYA_DEMO_MODE=false`, a `JWT_SECRET` of at least 32 characters, and `EMERGENCY_PIN_HASH` (a bcrypt hash of the operator PIN). Without the last one the emergency endpoint returns 503 instead of falling back to a known code.
