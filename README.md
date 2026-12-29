# AniSkolar Frontend

Frontend for AniSkolar, the DLSU-D scholarship portal. Built with React 19,
TypeScript, Vite and Tailwind CSS 4, deployed on Vercel (`aniskolar.com`).
It talks to the AniSkolar backend API (`AniSkolar_Backend`).

For what the system does, see [FEATURES.md](FEATURES.md).

## Who uses it

- **Students** sign in with Microsoft (school email) through Clerk, complete
  their profile, explore scholarships, apply, and follow their applications.
  Scholars also renew, log duty hours (SFAG), and see their evaluations.
- **Scholarship offices** (the AdSO, POLCA, the Alumni Office, members-only
  offices like the SDO and ROTC, and the student governments) use the admin
  console: applications and the approval chain, scholars, renewals, duty
  hours, messages, announcements, statistics and exports.
- **Office heads** (where SFAG scholars render duty) use the office portal to
  confirm or flag duties and evaluate their scholars.

## Requirements

- Node.js (LTS)
- npm
- The AniSkolar backend running (default `http://localhost:5000`)
- A Clerk publishable key

## Setup

```bash
cd AniSkolar_Frontend
npm install
```

Copy `.env.example` to `.env` (never commit it) and set:

| Setting | Needed | What it's for |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `VITE_API_BASE_URL` | No | Backend address, default `http://localhost:5000` |
| `VITE_SENTRY_DSN` | No | Error reporting; leave empty locally |

## Run

```bash
npm run dev       # http://localhost:3000
```

## Build and check

```bash
npm run build     # production build into dist/
npm run preview   # serve the build locally
npm run lint      # type-check (tsc --noEmit)
```

## End-to-end tests

Playwright tests in `e2e/` run the app in Chromium, at desktop and iPhone
size, with the backend mocked:

```bash
npm run test:e2e          # run everything
npm run test:e2e:ui       # watch and step through tests
npm run test:e2e:report   # last run's report
```

Setup and what's covered: [e2e/README.md](e2e/README.md).

## Deployment

Vercel builds `main` automatically. `vercel.json` sends every page route to
`index.html` but leaves `/assets/` alone, so a missing file from an old build
returns 404 instead of the page. If a browser still has an old build open
and a page fails to load, the app reloads itself once to pick up the new
build (`src/main.tsx`).

## Project structure

```text
AniSkolar_Frontend/
├── e2e/                  # Playwright tests
├── public/
├── src/
│   ├── components/       # shared UI (sidebar, cards, dialogs, messages, …)
│   ├── data/             # scholarships, offices, programs
│   ├── layouts/
│   ├── pages/
│   │   ├── student/      # student portal
│   │   ├── admin/        # admin console for scholarship offices
│   │   └── office/       # office head portal
│   ├── types/
│   ├── utils/
│   ├── sentry.ts         # Sentry setup (personal data scrubbed)
│   ├── App.tsx           # routes
│   └── main.tsx
├── vendor/               # SheetJS (xlsx) package, installed from here
├── vercel.json
├── vite.config.ts
└── package.json
```

## How a session works

1. The user signs in through Clerk.
2. The app calls the backend `GET /api/students/me`.
3. A student with a profile gets the student portal; one without is sent to
   complete their profile first.
4. Staff accounts (Clerk metadata `role: "admin"` and an `office`) get the
   admin console for their office; office heads get the office portal.
5. Every request carries the Clerk session token, and the backend decides
   what each account may see.
