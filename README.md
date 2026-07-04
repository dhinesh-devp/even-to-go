# Evento — Live College Event Hub

A dark-themed, live event management site: departments, events with QR
codes, team registration, live rounds (quarterfinal → semifinal → final),
leaderboards, winner announcements, a news page, and a memories/gallery page.

Built with plain HTML/CSS/JS + **Supabase** (free forever, no credit card
needed) so it can be hosted free on GitHub Pages, with data shared live
across every user's device — not just your own browser.

---

## Files in this project

```
evento/
├── index.html            → page shell
├── style.css              → dark theme + animations
├── app.js                  → all app logic (auth, routing, live data)
├── supabase-config.js     → YOU paste your Supabase keys here
├── supabase-schema.sql    → run this once to create your database tables
└── README.md               → this file
```

---

## STEP 1 — Create your free Supabase account

1. Go to **https://supabase.com** → click **Start your project** (top right).
2. Sign up with your Gmail (fastest) or email.
3. Click **New project**.
4. Fill in:
   - **Name**: `evento` (anything you like)
   - **Database password**: type any strong password and **save it somewhere** (you probably won't need it again, but keep it safe).
   - **Region**: pick the one closest to you (e.g. Mumbai / Southeast Asia).
5. Click **Create new project**. Wait ~1–2 minutes while it sets up — no card, no payment page, nothing to enter.

---

## STEP 2 — Create your database tables

1. In the left sidebar of your new project, click the **SQL Editor** icon (looks like `>_`).
2. Click **New query**.
3. Open the file **`supabase-schema.sql`** from this project, select all the text, copy it.
4. Paste it into the SQL Editor box.
5. Click **Run** (bottom right, or Ctrl+Enter).
6. You should see "Success. No rows returned." — that means all your tables
   (profiles, departments, events, teams, news, gallery) were created.

---

## STEP 3 — Turn off "confirm your email" (so signup works instantly)

By default Supabase makes new users click a confirmation link in their email
before they can log in. For a college project, turn this off so signup logs
you straight in:

1. Left sidebar → **Authentication** → **Sign In / Providers** (or **Providers** tab).
2. Click on **Email**.
3. Find the toggle **"Confirm email"** → turn it **OFF**.
4. Save.

---

## STEP 4 — Get your keys and paste them into the project

1. Left sidebar → click the **⚙ Settings** (gear icon, near the bottom).
2. Click **API** (or **Data API**).
3. You'll see:
   - **Project URL** — looks like `https://abcdefgh.supabase.co`
   - **anon public** key — a long string of letters/numbers
4. Open **`supabase-config.js`** in this project (you can edit it directly
   on GitHub later — see Step 6) and replace:
   ```js
   const SUPABASE_URL = "PASTE_YOUR_PROJECT_URL";
   const SUPABASE_ANON_KEY = "PASTE_YOUR_ANON_PUBLIC_KEY";
   ```
   with your real values, keeping the quotes.
5. (Optional but recommended) In the same file, change `SIGNUP_CODES.HOST`
   and `SIGNUP_CODES.MODERATOR` to your own secret words — whoever types
   the HOST code at signup becomes the full admin of your event site.

---

## STEP 5 — Push this project to GitHub

If you're new to GitHub, do this entirely on the website — no terminal needed:

1. Go to **https://github.com** → log in (create a free account if you don't have one).
2. Click the **+** icon (top right) → **New repository**.
3. Name it `evento` → keep it **Public** → **Create repository**.
4. On the new repo page, click the link **"uploading an existing file"**.
5. Drag and drop these 5 files into the box: `index.html`, `style.css`,
   `app.js`, `supabase-config.js` (with your real keys already pasted in),
   `supabase-schema.sql`.
6. Scroll down → **Commit changes**.

### Editing a file later (like supabase-config.js) directly on GitHub
1. Open the file in your repo → click the **pencil ✏️ icon** (top right of the file view).
2. Edit the text → scroll down → **Commit changes**.
No need to install anything on your computer.

---

## STEP 6 — Turn on GitHub Pages (make it live)

1. In your repo, click **Settings** (top tab).
2. Left sidebar → **Pages**.
3. Under "Build and deployment" → Source: **Deploy from a branch**.
4. Branch: select **main**, folder **/(root)** → **Save**.
5. Wait ~1 minute, refresh the page. GitHub shows your live link:
   `https://YOUR-USERNAME.github.io/evento/`
6. Open that link — your site is now live for anyone to visit.

---

## STEP 7 — Try it out

1. Open your live link.
2. Click **Sign up**. Fill your name, email, password, department, and in
   the last box type your **HOST code** (from `supabase-config.js`) to
   become the host.
3. You're logged in! Go to **Departments** → add your college departments.
4. Go to **Admin** → **+ Add event** → fill in category, date, fee, rules, etc.
5. Share the live link with your classmates — they sign up as normal
   participants, browse events, and hit **Register**.
6. As host, open **Admin → Manage** on any event to move it **Live**,
   change the round (Quarterfinal → Semifinal → Final), update team
   points, and **declare the winner** (confetti included 🎉).

---

## Notes for your submission

- Data lives in Supabase (a real Postgres database) — it updates for
  **every visitor**, not just your own device. Reload the page to see the
  latest updates from the host/moderator (this project keeps things simple
  with reload-to-refresh instead of instant push updates).
- Signup "codes" are a simple way to assign roles for a college project.
  For a production app you'd assign roles from a private admin screen
  instead of a shared secret word.
- News and gallery photos are added as **image URLs** (upload a photo to
  any free image host and paste the link) since this is a static site
  without its own file upload storage.
- Free Supabase projects pause automatically after 7 days with no
  activity — just open the Supabase dashboard and click **"Restore/Unpause
  project"** if that happens before your submission/demo.
