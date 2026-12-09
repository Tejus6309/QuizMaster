# QuizMaster

**Learn smarter. Practice consistently. Track your progress.**

[![QuizMaster checks](https://github.com/Tejus6309/QuizMaster/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Tejus6309/QuizMaster/actions/workflows/checks.yml)

QuizMaster is a full-stack, interactive quiz and learning platform built as an **FEE-II academic project**. It combines a responsive React frontend, a Node.js REST API, and MySQL to help learners practice questions, create personalized quizzes, and track their performance over time.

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
| Database | MySQL, mysql2 |
| External APIs | Open Trivia Database (Axios), GitHub REST API (Fetch) |
| Testing | Node.js Test Runner, Jest, React Testing Library |
| Code quality and CI | ESLint, GitHub Actions |

## Getting started

### Prerequisites

- Node.js 24 (recommended, matching the CI environment) and npm
- MySQL Server 8.0.16 or newer
- MySQL Workbench or a MySQL command-line client
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Tejus6309/QuizMaster.git
cd QuizMaster
npm ci
```

### 2. Set up the MySQL database

Open MySQL Workbench, connect as a database administrator, and execute these SQL files in order:

| File | Purpose |
| --- | --- |
| [`database/01-schema.sql`](database/01-schema.sql) | Creates the database, tables, constraints, and indexes. |
| [`database/02-views.sql`](database/02-views.sql) | Creates database views for reporting and analysis. |
| [`database/04-saved-quizzes.sql`](database/04-saved-quizzes.sql) | Adds support for saved quiz collections. |
| [`database/03-sample-data.sql`](database/03-sample-data.sql) | Optional fictional sample records for coursework reports. |

If you already have a working QuizMaster database, do not reset it. Apply the saved-quiz migration if it has not already been applied.

Create a dedicated local database account if you do not have one:

```sql
CREATE USER 'quizmaster_app'@'localhost' IDENTIFIED BY 'replace-with-your-db-password';
GRANT SELECT, INSERT, UPDATE, DELETE ON quizmaster.* TO 'quizmaster_app'@'localhost';
```

### 3. Configure your environment

In PowerShell, run:

```powershell
Copy-Item .env.example .env
```

On Linux or macOS, run `cp .env.example .env` instead.

Edit `.env` using your local database account details:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=quizmaster
DB_USER=quizmaster_app
DB_PASSWORD=replace-with-your-db-password
```

**Never commit your `.env` file or real database credentials.** The repository includes only the `.env.example` template.

### 4. Start the application

```bash
npm run dev
```

Open the local address printed by Vite, usually [http://localhost:5173](http://localhost:5173). Register a new account, sign in, and start a quiz.

Vite runs the React application and the Node.js API on the same port, so a second server terminal is not required. MySQL must be running separately. Visit `/api/health` on the local server to check database connectivity.

> The complete MySQL-backed application is designed to run locally through the included Vite middleware. A static frontend deployment alone does not host the Node API or connect to a local MySQL database; production hosting requires a separately supported API and database configuration.

## Project structure

```text
QuizMaster/
��� src/
�   ��� components/      # Reusable UI components and icons
�   ��� context/         # Authentication and toast context
�   ��� data/            # Curated question bank
�   ��� hooks/           # Reusable React hooks
�   ��� lib/             # MySQL and quiz collection API clients
�   ��� routes/          # Application pages
�   ��� services/        # External trivia API
�   ��� store/           # Zustand state
�   ��� styles/          # Responsive layout and theme
�   ��� utils/           # Validation, statistics, and storage helpers
�   ��� App.jsx          # Routes and main application flow
�   ��� main.jsx         # React entry point
��� server/              # REST API, authentication, and SQL operations
��� database/            # Schema, views, sample data, and migrations
��� tests/               # Unit, integration, and UI tests
��� public/              # Favicon and background artwork
��� .github/workflows/   # Continuous integration
��� .env.example        # Environment variable template
��� vite.config.js      # Vite configuration and API middleware
��� package.json        # Dependencies and npm scripts
```

## Architecture and database

The browser communicates with the Node API through `/api/` routes. Only the server connects to MySQL using parameterized SQL queries. Authentication uses salted password hashing and HTTP-only session cookies; account-specific queries are scoped to the signed-in learner.

The database stores learners, categories, quizzes, questions, answer options, attempts, attempt answers, study cart entries, authentication sessions, and saved quiz collections. Quiz attempts preserve their question snapshots so that historical results remain meaningful when questions are edited.

See the [database setup and verification guide](database/README.md) for additional SQL commands and troubleshooting.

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

QuizMaster demonstrates component-based React development, reusable hooks, controlled forms, routing, contextual state, API integration, CRUD operations, responsive design, MySQL relational modeling, and automated testing. For syllabus mapping and presentation preparation, refer to the [FEE-II Viva Guide](FEE-II-VIVA-GUIDE.md).

---

**Project:** QuizMaster | **Repository:** [Tejus6309/QuizMaster](https://github.com/Tejus6309/QuizMaster)
