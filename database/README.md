# QuizMaster with MySQL

The default app mode uses MySQL for accounts, profiles, quiz sessions, answer choices, scores, attempt history, the Study Cart, and Custom Question Studio. The React client calls a same-origin Node API. Only the API connects directly to MySQL.

## Start locally

1. Install Node.js 22.13+ or 24 and MySQL Server 8.0.16+. MySQL Workbench can run the database scripts.
2. In Workbench, connect as a database administrator. Run `database/01-schema.sql`, then `database/02-views.sql`. Run `database/03-sample-data.sql` if you want fictional rows for the assignment reports.
3. In Workbench, create a dedicated local application account. Replace the example password with your own.

   ```sql
   CREATE USER 'quizmaster_app'@'localhost' IDENTIFIED BY 'replace-with-your-db-password';
   GRANT SELECT, INSERT, UPDATE, DELETE ON quizmaster.* TO 'quizmaster_app'@'localhost';
   ```

4. From the project folder, copy `.env.example` to `.env` and set `DB_PASSWORD`. Update the host, port and user only if your MySQL setup uses different values.
5. From the project folder, run:

   ```sh
   npm ci
   npm run dev
   ```

6. Open the address printed by Vite and create a QuizMaster account. Play a quiz, save a question to the Study Cart, and check History after submitting. The history and bookmarks are available when you sign back into the same account.

Vite serves the API on the same port as React. Check /api/health on the address shown by Vite. The database service runs inside the Vite development process, not a second terminal. MySQL itself must be running.

For local MySQL, use `DB_HOST=127.0.0.1`. The API permits MySQL's RSA key retrieval only for loopback hosts so password-based accounts can complete their first login. If you see `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` with a remote database, configure verified TLS or a pinned server public key for that connection.

## Verify in Workbench

```sql
USE quizmaster;

SELECT q.quiz_code, a.status, a.started_at, a.submitted_at
FROM Attempt a
JOIN Quiz q ON q.quiz_id = a.quiz_id
ORDER BY a.started_at DESC;

SELECT * FROM v_submitted_scores;
SELECT * FROM v_quiz_activity;

SELECT l.email, q.prompt_text, s.saved_at
FROM Study_Cart s
JOIN Learner l ON l.learner_id = s.learner_id
JOIN Question q ON q.question_id = s.question_id
ORDER BY s.saved_at DESC;
```

Quiz starts save a reusable snapshot of the selected questions and their display positions. The API saves submitted choices together and calculates scores from stored options. Unanswered items still count toward the possible score. The 20-second question clock runs in the browser. The API checks the recorded time and answer references on submission. Editing a custom question creates a new version so earlier quiz results retain their original answer key.

The nine assignment relations are in `01-schema.sql`. The app also uses `Auth_Session` and several technical columns for login sessions, snapshot identifiers, and safe submission retries. Coursework sample learners support reports and have no usable login password. Create a separate account in the app to test the UI.

## Existing accounts and data

Keep your existing quizmaster database. If it was created by the earlier MySQL edition, run only 04-saved-quizzes.sql to add the saved collection table. For a fresh setup, also run 04-saved-quizzes.sql after 01-schema.sql and 02-views.sql. No existing data is reset.
