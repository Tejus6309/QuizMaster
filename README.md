# QuizMaster

**Learn smarter. Practice consistently. Track your progress.**

[![QuizMaster checks](https://github.com/Tejus6309/QuizMaster/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Tejus6309/QuizMaster/actions/workflows/checks.yml)

QuizMaster is a full-stack, interactive quiz and learning platform built as an **FEE-II academic project**. It combines a responsive React frontend, a Node.js REST API, and Supabase PostgreSQL to help learners practice questions, create personalized quizzes, and track their performance over time.

## Features

| Feature | Description |
| --- | --- |
| User authentication | Register, sign in, sign out, and access a personal profile through protected routes. |
| Customizable quizzes | Choose a topic, difficulty, and question count from the curated question bank. |
| Live trivia | Fetch new multiple-choice questions from the Open Trivia Database using Axios. |
| Timed quiz interface | Answer questions with a timer, progress indicator, and question navigation. |
| Detailed results | Review scores, accuracy, correct answers, explanations, and retry incorrect questions. |
| Dashboard and history | View saved attempts, learning statistics, and performance trends. |
| Study Deck | Bookmark challenging questions for later practice. |
| Custom Question Studio | Create, edit, search, and delete your own questions. |
| Quiz collections | Create and manage reusable quizzes from curated and custom questions. |
| Explore and search | Browse topics with filtering, sorting, pagination, and debounced search. |
| GitHub profile viewer | Search public GitHub profiles from the application. |

The interface uses a **Sand Beige & Deep Teal** color scheme and adapts to desktop and mobile screens.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, JavaScript (ES6+), HTML, CSS, Vite |
| Routing | React Router |
| State management | React Context API, Zustand, React hooks |
| Backend | Node.js, same-origin REST API |
| Database | Supabase PostgreSQL, HTTPS Data API |
| External APIs | Open Trivia Database (Axios), GitHub REST API (Fetch) |
| Testing | Node.js Test Runner, Jest, React Testing Library |
| Code quality and CI | ESLint, GitHub Actions |

## Deploy on Vercel with Supabase

### 1. Create the database

1. Open [Supabase](https://supabase.com/dashboard) and create a project (a free plan is sufficient for a small demo).
2. Open **SQL Editor → New query**.
3. Copy and run the complete [database/supabase.sql](database/supabase.sql). The script creates the tables, foreign keys and access restrictions in one transaction.
4. In your Supabase project dashboard, copy the **Project URL** and the **Secret API key** (`sb_secret_...`) from **Connect** or **Settings → API Keys**. An older project can use its legacy service-role key instead.

### 2. Configure Vercel

Import this GitHub repository into Vercel and use the Vite framework preset. For your existing Vercel deployment, go to **Project → Settings → Environment Variables** and add:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Your Supabase project URL, e.g. `https://YOUR-PROJECT-REF.supabase.co` |
| `SUPABASE_SECRET_KEY` | Your server-only secret API key |
| `COOKIE_SECURE` | `true` (optional; automatically enabled on Vercel) |

Select Production (and Preview if you want preview deployments to use this database), then **Redeploy**. Never add a `VITE_` prefix to your secret key or commit it to GitHub.

The included `api/handler.mjs` Vercel Function and `vercel.json` routing expose the same REST endpoints used locally, including registration, login and quiz history. The React SPA also supports refreshing directly on its routes.

### 3. Verify

Open `https://YOUR-DEPLOYMENT.vercel.app/api/health`. A healthy deployment returns:

```json
{"ok":true,"database":"supabase"}
```

Register a new test account. Complete a quiz, bookmark a question, create a custom question and save a quiz collection. Log out and log in again to confirm the records persist. Supabase Table Editor shows the `qm_*` tables. A 503 health response includes a safe configuration hint. Check the project URL and secret key, ensure the Data API is enabled with the `public` schema exposed, and run `database/supabase.sql` in the same Supabase project. Redeploy after changing Vercel environment variables.

### Run locally

Prerequisites: Node.js 24 recommended, npm, Git and a Supabase project initialized above.

```bash
git clone https://github.com/Tejus6309/QuizMaster.git
cd QuizMaster
npm ci
```

In PowerShell:

```powershell
Copy-Item .env.example .env
```

Set the same two Supabase variables in `.env`, then run `npm run dev`. Vite serves the frontend and Node API on the same port. Visit the URL shown by Vite.

## Architecture

- React calls the same-origin Node REST API at `/api/*`.
- The server calls Supabase's Data API over HTTPS. The secret key never reaches the browser.
- QuizMaster retains its existing account authentication: scrypt password hashes, hashed session tokens and HTTP-only cookies. It does not use Supabase Auth; app accounts appear in `qm_learners`.
- The Supabase schema uses account-scoped relational tables, JSONB question/answer snapshots, and row-level security. Anonymous and authenticated Supabase roles have no direct access to these tables.
- The server verifies ownership and computes scores from stored snapshots; conditional updates prevent duplicate submissions.
- LocalStorage retains only UI preferences.

Existing MySQL data is not automatically migrated. This repository now contains only the Supabase database setup; no original database has been deleted.

## Project structure

```text
QuizMaster/
  api/                   Vercel Node function
  server/                API, account sessions, quiz logic, Supabase client
  database/supabase.sql  PostgreSQL schema and privileges
  src/                   React components, routes, hooks, state and styling
  tests/                 Unit, API integration and UI tests
  public/                Static assets
  .env.example           Server-side environment template
  vercel.json            API and SPA routing
  vite.config.js         Local Vite API middleware
```

## Development and verification

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development application and API. |
| `npm run lint` | Check JavaScript and React code quality. |
| `npm run test:unit` | Run unit tests. |
| `npm run test:setup` | Install UI test dependencies. |
| `npm run test:ui` | Run Jest and React Testing Library tests. |
| `npm test` | Run unit tests and the UI suite if installed. |
| `npm run build` | Create the optimized production frontend build. |
| `npm run preview` | Preview the production build with the local API. |

To run the complete verification suite:

```bash
npm run lint
npm run test:unit
npm run test:setup
npm run test:ui
npm run build
```

GitHub Actions runs these checks on pushes and pull requests.

## Academic relevance

QuizMaster demonstrates component-based React development, reusable hooks, controlled forms, routing, contextual state, API integration, CRUD operations, responsive design, PostgreSQL relational modeling and JSONB snapshots, and automated testing.

---

**Project:** QuizMaster | **Repository:** [Tejus6309/QuizMaster](https://github.com/Tejus6309/QuizMaster)
