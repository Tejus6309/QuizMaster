# QuizMaster FEE-II – Full edition

This edition keeps the original application, MySQL backend and existing question data.
It adds the navy/turquoise/gold home and catalog design rather than replacing the functional screens.

## Run the project

1. Open this folder in VS Code.
2. Run `npm ci`.
3. Copy your existing working .env into this folder (or run `Copy-Item .env.example .env` and enter your own MySQL password).
4. If QuizMaster is already set up in MySQL, retain its database and existing tables. Run only `database/04-saved-quizzes.sql` in MySQL Workbench to add the new saved quiz table. For a fresh database follow `database/README.md` first.
5. Run `npm run dev` and open the local URL shown by Vite.

The archive excludes .env and node_modules. Your database credentials and stored data are not redistributed. The original database is not reset or changed by installing the app.

## Preserved and added features

| Feature | Where to find it |
| --- | --- |
| Quiz configuration, question count, topic, difficulty and live trivia API | Challenge Setup |
| New home, featured subjects and search/filter/sort/pagination catalog | Home / Explore quizzes |
| Original timed question flow, navigation and review | Quiz |
| Results, retake and retry incorrect questions | Results |
| Performance analytics, GitHub profile viewer | Dashboard / Profile |
| Saved tricky questions and study cart | Study Deck |
| Custom question CRUD, bank explorer | Study Deck tabs |
| History, dates, statistics, delete and paging or infinite scroll | History |
| Account creation, sign-in, protected pages | Login / Register |
| Create, view, edit and delete reusable quiz collections | Manage quizzes |

Manage quizzes references original curated and custom questions, avoiding duplicate records. Its MySQL CRUD API is authenticated and the additional table is learner-scoped. Use Custom Question Studio to edit your own questions.

## Tests and syllabus

- `npm run lint`: ESLint checks.
- `npm test`: unit tests and Jest suite when its dependencies are installed.
- `npm run test:setup`: install the optional Jest and React Testing Library dependencies.
- `npm run test:ui`: run the UI and integration suite.
- `npm run build`: production build.

The original FEE-II-VIVA-GUIDE.md contains the academic syllabus mapping. New examples:
SubjectCard demonstrates props and memoization; ExploreScreen demonstrates debouncing,
filtering, sorting and pagination; CollectionsScreen demonstrates controlled forms, validation,
REST CRUD, loading/error/retry and modals; HistoryScreen demonstrates infinite scroll.
