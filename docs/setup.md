# Setup: real Google and GitHub sign-in

Everything runs and tests without these steps (browser tests use a local test database and a
test-only sign-in). Do this once to make **real** sign-in work.

## 1. Create a Supabase project

1. Go to <https://supabase.com>, sign in, **New project**. Pick a region near your users and save the database password.
2. **Project Settings → API**: copy the **Project URL** and the **publishable key**.
3. **Connect → ORMs** (or *Transaction pooler*): copy the connection string, put your database password in it.

## 2. Fill in `.env.local`

Copy `.env.example` to `.env.local` and paste the three values from step 1.
Keep `NEXT_PUBLIC_SITE_URL=http://localhost:3000` while developing.

## 3. Create the database tables

```bash
npm run db:migrate
```

## 4. Turn on Google sign-in

1. Google Cloud Console → **APIs & Services → Credentials → Create credentials → OAuth client ID** (type: Web application).
2. **Authorised redirect URI**: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`
3. Copy the client ID and secret into Supabase → **Authentication → Sign In / Providers → Google**, and enable it.

## 5. Turn on GitHub sign-in

1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. **Authorization callback URL**: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`
3. Copy the client ID and a new client secret into Supabase → **Authentication → Sign In / Providers → GitHub**, and enable it.

## 6. Allow our return address

Supabase → **Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (later: your real domain)
- **Redirect URLs**: add `http://localhost:3000/auth/callback` (later also `https://YOUR-DOMAIN/auth/callback`)

## 7. Run it

```bash
npm run dev
```

Open <http://localhost:3000>, click **Get started**, and sign in with Google or GitHub.

## 8. Room files (Supabase Storage)

In local mode files are saved under `.data/uploads`. On Supabase they go to a **private** bucket that only the server reads:

1. In the Supabase dashboard open **Storage → New bucket**, name it `room-files`, and leave **Public bucket** off.
2. Open **Project Settings → API keys** and copy the **secret** (service role) key into `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`. Never put this key in anything the browser can see.
3. Optional: set `SUPABASE_STORAGE_BUCKET` if you named the bucket differently.

Members download through the app (`/clans/<clan>/rooms/<room>/files/<file>`), which checks membership before streaming the bytes, so the bucket needs no public access or storage policies.

## 9. Related problems and search (optional AI)

Related problems, the duplicate warning while posting, and search work out of the box with a
built-in word matcher (it matches shared words and word forms). For matching by meaning, add a
[Voyage AI](https://www.voyageai.com/) key to `.env.local`:

```bash
VOYAGE_API_KEY=pa-...
```

Then embed the existing Problems with the new model, and in admin settings raise the related
problems minimum score (real models score higher; around 50 is a good start):

```bash
npm run sample-data -- embed
```

The database needs the `vector` extension; the migrations enable it (Supabase has it built in).

## 10. Sample data for testing

```bash
npm run sample-data -- load     # 60 realistic Problems by 14 sample people; safe to run again
npm run sample-data -- remove   # deletes the sample people and everything they made
```

For a local database without Supabase, prefix with `DB_DRIVER=pglite PGLITE_DIR=.data/local-pglite`.
A local PGlite folder made before the PGlite 0.6 upgrade can't be opened any more: delete it (or
move it aside) and load the sample data again.

## 11. Admins (the startup team)

Admins verify accounts, change the app's thresholds and (with ticket 25) review reports. Sign in
once, then grant the role from the command line; there is no way to become admin inside the app:

```bash
npm run admin -- grant you@example.com
npm run admin -- revoke you@example.com
```

Admins see **Admin** in the account menu (`/admin`, `/admin/settings`); for everyone else those
pages don't exist.

## 12. AI moderation (optional)

New Problems, Solutions and comments are checked after they are saved. Anything suspicious lands
in the admin queue (`/admin/reports`) marked **AI flag**; nothing is hidden until an admin acts.
Without a key, built-in rules catch the obvious cases (link stuffing, sales spam, shouting, abuse).
Add an Anthropic key to have Claude review posts:

```bash
ANTHROPIC_API_KEY=sk-ant-...
```

Each check is one small request at low effort. If Claude can't be reached, the built-in rules run
instead.
