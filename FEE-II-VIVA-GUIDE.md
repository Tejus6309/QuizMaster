# QuizMaster - FEE-II syllabus and viva guide

The app uses the same quiz, account and MySQL workflows. The frontend is divided into routes, reusable components, contexts, hooks and services. No extra project is needed for most FEE topics.

## Syllabus mapping

| Topic | Where to demonstrate | Main files |
|---|---|---|
| Semantic HTML, responsive CSS, Flexbox, Grid | All pages at desktop and mobile widths | index.html, src/styles/ |
| ES6+ JavaScript | Question filtering, sorting, array operations, async functions, destructuring and spread | src/routes/StudyDeckScreen.jsx, src/utils/helpers.js |
| DOM manipulation | Escape key closes modal; scroll on pagination; HTML entity decoding | src/components/common/Modal.jsx, src/services/triviaApi.js |
| React components, props, hooks | Quiz question, progress bar, dashboard stats | src/components/QuestionCard.jsx, StatCard.jsx, src/hooks/ |
| React Router, navigation and dynamic routes | Navbar and /deck/explorer, /deck/crud, /deck/cart | src/App.jsx, src/components/Navbar.jsx, src/routes/StudyDeckScreen.jsx |
| Context API | Auth and toast providers; useAuth and useToast | src/context/AuthContext.jsx, ToastContext.jsx |
| Additional shared state | Study Cart and custom questions | src/store/useQuizStore.js |
| Controlled forms and validation | Register with invalid email, short password or mismatched password | src/routes/AuthScreen.jsx, src/utils/registration.js |
| Modal, tabs, dropdowns, toast | Custom Question Studio; create, edit or delete | src/components/common/, src/routes/StudyDeckScreen.jsx |
| Search, filter, sort and debounce | Study Deck -> Question Bank Explorer and History | src/hooks/useDebounce.js, src/components/common/SearchInput.jsx |
| Pagination and infinite scrolling | Explorer: switch between numbered pages and Infinite scroll | src/components/common/Pagination.jsx, InfiniteScroll.jsx |
| REST API via Axios | Select Live Trivia in quiz setup; loading, retry, error | src/services/triviaApi.js, src/routes/ConfigScreen.jsx |
| REST API via fetch | MySQL data requests; GitHub public profile search | src/lib/mysqlApi.js, src/components/GitHubProfileViewer.jsx |
| CRUD | Create, read, update and delete own questions | src/routes/StudyDeckScreen.jsx, src/store/useQuizStore.js, server/catalog.mjs |
| Mini project: GitHub profile viewer | Profile -> GitHub Profile Viewer | src/components/GitHubProfileViewer.jsx |
| Tested dashboard | Metrics and reusable memoized KPI cards | src/utils/dashboardStats.js, src/components/StatCard.jsx, tests/ |
| Unit, integration and UI tests | Run the commands below | tests/unit.test.mjs, tests/ui.test.jsx |
| Optimization | React.lazy, Suspense, useMemo, useCallback, React.memo | src/App.jsx, src/routes/DashboardScreen.jsx, src/components/StatCard.jsx |
| Code quality, version control, build | ESLint, clean folders, env template, workflow | eslint.config.js, .gitignore, .github/workflows/checks.yml |

## Quick demonstration order

1. Open /signup and demonstrate an invalid email, then register normally.
2. Configure and play a quiz; explain the QuestionCard props and timer.
3. Show an attempt on the dashboard and history; explain sorting and filtering.
4. Open Study Deck, create/edit/delete a test question using the modal.
5. In Explorer, search, filter, sort, switch pages, then enable Infinite scroll.
6. Open Profile and look up a public GitHub user, e.g. octocat. The API does not need a token for public profiles. Search a nonexistent username to demonstrate errors and retry.
7. Explain lazy routes, useMemo and memo. Run lint, unit tests, and the production build.

## Short viva answers

- **Props vs state:** Props are values passed from a parent. State is data that changes inside a component and causes it to render again.
- **Context API:** Shared data is available to descendants without passing props through every intermediate component. We use it for auth and toast notifications.
- **Debounce:** Waits 300 ms after typing stops before filtering the question list.
- **Pagination vs infinite scroll:** Pagination displays a specific slice of results; infinite scroll appends the next slice when the bottom button enters the viewport.
- **REST and CRUD:** The browser sends GET, POST, PUT and DELETE requests to the Node API, which communicates with MySQL.
- **Async/await:** Makes asynchronous API calls read like sequential steps. try/catch handles failures and finally resets loading state.
- **useMemo vs useCallback vs memo:** useMemo caches a calculated value; useCallback keeps a function reference stable; memo skips unnecessary component renders when its props have not changed.
- **Lazy loading/code splitting:** React.lazy imports page code only when it is needed. Suspense renders loading feedback until the module arrives.
- **Unit vs integration vs UI test:** Unit tests check a function; integration tests check cooperating pieces; UI tests simulate an action and check the screen.

## Run locally

Use the existing database setup guide (database/README.md). Run in separate terminals:

    npm run dev

## Verification

    npm run lint
    npm test
    npm run build

For Jest and React Testing Library, once npm access is available:

    npm run test:setup
    npm run test:ui

The default npm test runs the dependency-free unit tests, then also runs Jest when installed. If Jest is missing, it explicitly reports that the UI tests were not run. Use npm run test:ui when you need to require the Jest suite.

The test dependencies are separated into tests/package.json so the existing production package-lock.json and npm ci are unaffected. The tests do not need a MySQL server. The GitHub test mocks its network call.

## Deployment and GitHub practices

The workflow .github/workflows/checks.yml is ready to run on push/pull request after the project is placed in a GitHub repository. Do not commit .env or node_modules. Local development and preview serve React and the MySQL API on the same Vite port. For production use a Node host with the same-origin API and HTTPS; Vite preview is only a local build preview. The existing database README contains the full setup. No remote repository or deployment was changed.

GitHub REST endpoint documentation: https://docs.github.com/en/rest/users/users#get-a-user
