# Yanaphat’s portfolio

A React + Vite portfolio with an editable owner workspace, a Node.js + TypeScript / Express API deployed on Render, and Supabase Postgres + Auth.

## Architecture

```text
React ── email/password sign-in ──> Supabase Auth
React ── public reads / bearer-token writes ──> Node API (Render)
Node API ── caller-scoped Supabase client ──> Postgres + Row Level Security
```

Visitors can browse without signing in. Registered accounts are viewers. Admin membership is stored in a protected database table, never supplied by the browser or user metadata. The API verifies the bearer token with Supabase `getUser`, checks membership, validates content, and saves using the caller’s token. RLS independently restricts writes. **Neither app needs a secret/service-role key.**

Editable content: name, headline, introduction, location, optional public birth date, contact email, portrait, résumé and social links, education, skills, projects, experience, achievements, and hobbies. Entries support descriptions, start/end dates, image URLs, and external links. Admins can add, remove, and reorder entries. Saves publish the whole portfolio atomically with optimistic version checks. There is no draft/publish workflow.

## 1. Set up Supabase

1. Create a Supabase project. Copy the project URL and **publishable** key from project settings.
2. In SQL Editor, run [the portfolio migration](supabase/migrations/001_portfolio.sql), [the image storage migration](supabase/migrations/002_image_storage.sql), [the image deletion migration](supabase/migrations/003_image_deletion.sql), then [the seed](supabase/seed.sql). The seed preserves the original portfolio information; projects and unknown dates are intentionally empty. It does not overwrite existing content. Run migration 001 once, not on every deploy. For an existing project, run only migrations you have not applied yet; migration 003 enables deleting unused image files from the admin editor.
3. Enable email/password authentication. Keep email confirmation enabled. Set the Site URL to your frontend URL and allow `http://localhost:5173/login` plus `https://YOUR_FRONTEND/login` as redirect URLs. Set a minimum password length of 12 in Supabase as well as the frontend. Configure production SMTP for reliable confirmation/reset emails, and configure Auth rate limits/CAPTCHA as appropriate for public registration.
4. Create your account through `/login` → **Create a viewer account**, confirm its email, then copy its UUID from Supabase Authentication → Users.
5. As project owner, run this SQL, replacing the placeholder with your user UUID:

   ```sql
   insert into public.admins (user_id) values ('YOUR_USER_UUID');
   ```

6. Refresh the frontend after promotion. To revoke access:

   ```sql
   delete from public.admins where user_id = 'YOUR_USER_UUID';
   ```

Do not grant client write access to `admins`, disable RLS, or put secret/service-role keys in `VITE_*` variables. All portfolio fields are public, including birth date and contact details if filled in. Account emails are held by Supabase Auth separately.

Admins can upload portrait and entry images to Supabase Storage through the API. Follow the [image storage setup guide](docs/supabase-storage.md) and run migration 002 to create the public `portfolio-images` bucket and admin-only upload policies. Migration 003 adds permissions for **Delete image**, which schedules deletion of the stored file after a successful portfolio save. The API and database policies protect referenced images. **Clear image** only removes its reference. The API uses the admin's verified session and the existing publishable key, so no extra credentials or service-role key are needed. JPEG, PNG, and WebP images up to 5 MiB are validated, resized, stripped of metadata, and converted to WebP. Existing HTTPS URLs and `/assets/` images still work. Uploads become public objects immediately; save the portfolio to publish their references. Unused objects are not automatically deleted. Existing videos remain in the repository but are not loaded by the renovated frontend.

## 2. Run locally

Use Node **24.19+** (matching Render) and npm. On Windows with PowerShell script restrictions, use `npm.cmd` instead of `npm`.

```sh
npm ci
```

Copy `.env.example` to `.env`, and `server/.env.example` to `server/.env`. Fill in the same Supabase project URL and publishable key in both files. These local environment files are ignored by Git.

Frontend `.env`:

```dotenv
VITE_API_URL=http://localhost:3001
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Server `server/.env`:

```dotenv
PORT=3001
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
FRONTEND_ORIGINS=http://localhost:5173
```

Run these in separate terminals, from the repository root:

```sh
npm run dev:server
npm run dev
```

Open `http://localhost:5173`. Visit `/login` to sign in and `/admin` to edit. No backend configuration means an explicit setup/error state, not simulated saves or a silent fallback database.

## 3. Deploy the API to Render

Create a Render Blueprint from [render.yaml](render.yaml), or create a Node Web Service with the repository root as its root directory:

| Setting | Value |
| --- | --- |
| Build command | `npm ci && npm run build:server` |
| Start command | `npm run start --workspace server` |
| Health check | `/health` |
| Node version | `24.19.0` |

Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `FRONTEND_ORIGINS` in Render. Origins must be exact scheme + host (+ port), with **no trailing slash**; comma-separate multiple trusted frontend origins. Render supplies `PORT`. The API listens on `0.0.0.0`. `/health` checks process liveness; `/api/portfolio` also exercises database availability.

The rate limiter uses an in-memory store and assumes Render’s single reverse proxy. Configure a shared rate-limit store and review proxy settings before adding multiple API instances or another proxy.

## 4. Deploy the React frontend

The existing Vercel SPA rewrite is retained. Use `npm ci && npm run build` and publish `dist`. Other static hosts work if all frontend routes rewrite to `index.html`.

Set the frontend environment variables at **build time**, including `VITE_API_URL=https://YOUR_API.onrender.com`. Add the deployed frontend origin to Render’s `FRONTEND_ORIGINS` and the frontend `/login` URL to Supabase’s Auth redirect allowlist. Redeploy after changing frontend environment variables.

## Verification

```sh
npm run lint
npm run build
npm run build:server
npm test
```

API tests use a fake Supabase boundary to exercise public reads, authentication failures, viewer denial, admin updates, caller-token propagation, input validation, save conflicts, error handling, and CORS. They do **not** replace live verification of your Supabase project’s policies.

After connecting your project, check:

- Signed out: portfolio loads; `/admin` requests sign-in; API writes return 401.
- Confirmed viewer: can sign in, has viewer role, cannot edit; authenticated API writes return 403.
- Admin: edits survive a reload; add/reorder/delete work; invalid fields fail; two editor sessions saving from the same version produce a conflict.
- Supabase Data API: viewer update attempts affect no rows or are denied; viewers cannot insert into `admins`; admins can update portfolio content but cannot add other admins.
- Email confirmation and password recovery complete through the deployed `/login` URL.

Live authentication, SQL migration execution, persistence, and hosting require your Supabase/Render configuration and are not automatically provisioned by this repository.

## Layout

- `src/`: React portfolio, authentication screens, admin editor, API client.
- `server/src/`: typed Express API and Supabase database types.
- `shared/`: Zod validation used by both apps, original content seed.
- `supabase/`: schema, access policies, and initial content.
- `server/test/`: API and validation tests.
- `docs/supabase-storage.md`: image bucket setup, upload permissions, and migration from GCP.

References: [Supabase token verification](https://supabase.com/docs/reference/javascript/auth-getuser), [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security), [Render Node deployment](https://render.com/docs/deploy-node-express-app).
