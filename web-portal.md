# Agora Web Portal — Milestone 4

Next.js App Router portal for **politician self-registration**, **payment**, **admin verification**, and a **verified politician dashboard** shell. Lives alongside existing apps without modifying citizen mobile auth or voting APIs.

## Repository layout

| Path | Role |
|------|------|
| `web-portal/` | **New** Next.js 15 portal (this document) |
| `AgoraWeb-master/` | Legacy React (CRA) Argon **admin** UI — figures, consultations, surveys |
| `votingApp-new/` | React Native **citizen** app |
| `voter_app_backend-master/` | Flask API (Schema V2, `/admin/*`, `/user/*`, `/auth/*`) |

## Web portal structure

```
web-portal/src/
  app/                    # App Router routes
  components/ui/          # shadcn-style primitives
  components/layout/      # Sidebar, header, auth & dashboard shells
  components/forms/       # Signup & login forms
  components/politician/  # Charts, status cards
  components/admin/       # Applications table
  components/common/      # Verified badge, loading/empty/error states
  lib/api/                # Typed API client (admin + politician)
  lib/auth/               # localStorage session helpers
  lib/validations/        # Zod schemas
  types/                  # Shared TS types
  config/                 # Routes & site constants
```

## Routes

| Route | Audience | Purpose |
|-------|----------|---------|
| `/` | Public | Portal landing |
| `/auth/politician-signup` | Politician | Registration form (M4 fields) |
| `/auth/politician-login` | Politician | Separate from citizen login |
| `/auth/admin-login` | Admin | Uses existing `POST /admin/login` |
| `/politician/dashboard` | Politician | Approval index chart (verified) |
| `/politician/payment` | Politician | Stripe participation fee (TODO backend) |
| `/politician/verification-status` | Politician | Status pipeline UI |
| `/admin/politician-applications` | Admin | Application list + filters |
| `/admin/politician-applications/[id]` | Admin | Review, notes, approve/reject/request changes |

## Environment variables

Copy `web-portal/.env.example` to `web-portal/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://153.92.210.215
```

Local backend:

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:5000
```

## Run locally

```bash
cd web-portal
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
npm run build
npm start
```

## Migration from `AgoraWeb-master` (legacy admin)

| Legacy view (`routes.js`) | Legacy API | New portal status |
|---------------------------|------------|-------------------|
| `Login.js` | `POST /admin/login` | ✅ `/auth/admin-login` |
| `Index.js` (figures, filters) | `/admin/getPublicFigures`, `getPublicFigureDetailFiltered` | 🔜 Keep in Argon until ported |
| `Character.js` | `/admin/addFigure` | 🔜 Legacy |
| `Question.js` / `QuestionStat.js` | `/admin/addQuestion`, `questionVotesFiltered` | 🔜 Legacy |
| `Survey.js` / `SurveyStat.js` | `/admin/addSurvey`, `getSurveysFiltered` | 🔜 Legacy |
| `Suggestions.js` / `Reports.js` | `/admin/getSuggestions`, `getComplaints` | 🔜 Legacy |
| `Trend.js` | `/admin/mostLikedDisliked` | 🔜 Legacy |

**Auth pattern migrated:** form-urlencoded POST + `Bearer` token in `localStorage` (was `REACT_TOKEN_AUTH_AGORA`, now `agora_admin_token`).

**Milestone 4 (new):** politician flows are net-new; backend endpoints below are not implemented yet.

## API dependencies

### Existing (used today)

- `POST /admin/login` — admin authentication

### Milestone 4 backend (implemented)

| Endpoint | Purpose |
|----------|---------|
| `POST /politician/signup` | Create politician account (JSON) |
| `POST /politician/login` | Politician JWT (separate from citizen) |
| `GET /politician/me` | Profile + status |
| `GET /politician/status` | Application detail + SLA + history |
| `POST /politician/payment/checkout` | **501 placeholder** — Stripe TODO |
| `GET /admin/politician-applications` | List with filters |
| `GET /admin/politician-applications/:id` | Detail + SLA |
| `POST /admin/politician-applications/:id/approve` | Approve + create verified `publicFigure` |
| `POST /admin/politician-applications/:id/reject` | Reject application |
| `POST /admin/politician-applications/:id/request-changes` | Request changes |
| `POST /admin/politician-applications/:id/mark-paid` | **Dev/testing only** until Stripe |

`lib/api/politician.ts` calls the real API (no localStorage mock fallback).

### TODO — later milestones

| Endpoint | Purpose |
|----------|---------|
| Stripe Checkout + webhook | Mark `payment_received` automatically |
| `GET /politician/approval-trend` | Dashboard chart data |

### Schema notes (`voter_app_backend-master/sql/`)

- Consultations/surveys: unified `ballot`, `ballotLocation`, `ballotOption`, `ballotVote` (see `sql/README.md`)
- Politicians today: `publicFigure` rows created by admin — M4 needs `politicianApplication` table (or equivalent) + `isVerified` gate on citizen APIs

## QA checklist

- [ ] Home page loads; links to politician and admin flows
- [ ] Admin login against staging API (`NEXT_PUBLIC_API_BASE_URL`)
- [ ] Politician signup validation (all required fields)
- [ ] Politician login → verification status page
- [ ] Payment page shows clear TODO when Stripe not wired
- [ ] Admin applications list: filter by status, search
- [ ] Admin detail: SLA badge, internal notes, three actions
- [ ] Verified politician dashboard shows chart placeholder + verified badge
- [ ] Sign out clears session (admin + politician)
- [ ] Mobile app and citizen `/auth/*` unchanged
- [ ] `npm run build` succeeds

## What we did not change

- `voter_app_backend-master` production routes for citizens
- `votingApp-new` / `votingApp-master` mobile apps
- `AgoraWeb-master` (still runnable for legacy admin CRUD)
