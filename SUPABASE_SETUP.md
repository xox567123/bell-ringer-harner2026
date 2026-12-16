# Supabase setup

The app stores one current bell ringer in Supabase and listens for database
changes so updates appear on connected devices.

1. Create a Supabase project and open its SQL Editor.
2. Open `supabase-setup.sql` in the GitHub repository, copy the entire contents
   of the file, paste that SQL into a new query in the Supabase SQL Editor, and
   click **Run**. Do not type the filename itself into the editor. Its write
   policy is restricted to `ryan.harner@greatoaks.org`.
3. In Authentication settings, disable public sign-ups and create the teacher
   account. Enable email/password sign-in.
4. In the GitHub repository, open Settings → Secrets and variables → Actions →
   Variables and create a repository variable named `SUPABASE`. Set its value
   to JSON containing the project URL and anon/publishable key from Project
   Settings → API:

   ```json
   {"url":"https://your-project.supabase.co","anonKey":"your-anon-or-publishable-key"}
   ```

5. In Database → Replication (or the table's Realtime settings), enable Realtime
   for the `public.bellringer` table.
6. In repository Settings → Pages, select GitHub Actions as the build and
   deployment source. The workflow deploys on every push to `main`; after
   adding or changing `SUPABASE`, run the Deploy GitHub Pages workflow once.

Anyone can read the current prompt. Row-level security allows updates only from
the configured teacher email. The anon/publishable key is intended to be
public; the database policies, not the key, enforce access. Never put a
Postgres connection string or service-role key in `SUPABASE`.
