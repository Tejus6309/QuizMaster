# Database setup

QuizMaster uses Supabase PostgreSQL through the HTTPS Data API.

1. Create a dedicated Supabase project with the Data API enabled.
2. Open **SQL Editor → New query** and run the complete [supabase.sql](supabase.sql) script.
3. Configure the project URL and server-only secret API key as described in the main README.
4. Check `/api/health` after starting or deploying QuizMaster. It should return `{"ok":true,"database":"supabase"}`.

The schema creates five account-scoped tables: learners, sessions, questions (including bookmarks), attempts (immutable question snapshots and answers), and collections. Row-level security is enabled and browser roles have no direct table privileges; the same-origin application API checks the account session before making requests. Keep the secret API key on the server only.

The numbered MySQL scripts are retained as historical coursework material. They are not needed for the Supabase deployment. Existing MySQL records are not automatically imported; no original database is deleted.
