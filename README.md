# QuizMaster FEE-II - MySQL edition

React + Vite + JavaScript + CSS, React Router, Context API and Zustand.
MySQL stores all accounts, questions, quiz attempts, results, study cart and saved quiz collections.
A small server-side API runs inside Vite on the same port as React; no separate terminal is needed.

## Setup

1. Ensure MySQL Server is running.
2. If you have the existing quizmaster database, keep it and run database/04-saved-quizzes.sql once. For a fresh database follow database/README.md (01, 02, 04; sample rows in 03 are optional).
3. Copy your previous working .env file to this folder or copy .env.example to .env and fill in DB_PASSWORD. Never expose database credentials to the browser.
4. In this folder run npm install and npm run dev.
5. Open the local address Vite prints. Register or sign in with your MySQL-backed account.

## Home and access control
Visitors open directly to the Login/Sign Up page. All quiz and account pages are protected by the shared ProtectedRoute component; signed-in users see the full navigation. Signing out returns to the login form.

## Commands
- npm run dev: start the app and its database API together.
- npm run build: produce the frontend build.
- npm run preview: locally preview the built project and database API.
- npm run lint: ESLint.
- npm test: unit tests and UI tests if the test dependencies are installed.
- npm run test:setup: install Jest and React Testing Library.
- npm run test:ui: run UI tests.

## Syllabus
See FEE-II-VIVA-GUIDE.md and MERGE-GUIDE.md.
The existing quiz customization, live trivia, results, history, analytics, study cart, custom question studio, GitHub viewer, quiz collections and simple responsive UI are retained.
localStorage stores only trivia setup preferences. Database CRUD uses the MySQL API with parameterized SQL and authenticated learner ownership.
