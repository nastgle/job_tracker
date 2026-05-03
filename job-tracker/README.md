# MASSIVE SLAY — Job Application Tracker
## Setup Guide

---

## What you need
- A free [Supabase](https://supabase.com) account
- A free [Vercel](https://vercel.com) account
- A free [GitHub](https://github.com) account (to deploy to Vercel)
- Node.js installed locally (only for running locally)

---

## Step 1 — Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New project**, give it a name (e.g. `job-tracker`), set a password, pick your region
3. Wait for the project to spin up (~1 minute)
4. Go to **SQL Editor** (left sidebar)
5. Click **New query**, paste the entire contents of `supabase-schema.sql`, and click **Run**
6. Go to **Project Settings → API**
7. Copy:
   - **Project URL** → you'll need this as `REACT_APP_SUPABASE_URL`
   - **anon / public** key → you'll need this as `REACT_APP_SUPABASE_ANON_KEY`

---

## Step 2 — Deploy to Vercel

### Option A: Via GitHub (recommended for easy updates)

1. Push this folder to a GitHub repo:
   ```bash
   cd job-tracker
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```

2. Go to [vercel.com](https://vercel.com) → **Add New Project**
3. Import your GitHub repo
4. Vercel will auto-detect it as a React app
5. Before deploying, click **Environment Variables** and add:
   - `REACT_APP_SUPABASE_URL` → your Supabase project URL
   - `REACT_APP_SUPABASE_ANON_KEY` → your Supabase anon key
6. Click **Deploy**
7. Your app will be live at `https://your-app.vercel.app`

### Option B: Vercel CLI (faster)

```bash
npm install -g vercel
cd job-tracker
vercel
# Follow the prompts, add env vars when asked
```

---

## Step 3 — Run locally (optional)

```bash
cd job-tracker

# Copy and fill in your env file
cp .env.example .env.local
# Edit .env.local with your Supabase values

npm install
npm start
# Opens at http://localhost:3000
```

---

## Step 4 — Configure the AI autofill

1. Open your deployed app (or localhost)
2. Go to **Settings** (top right nav)
3. Paste your **Anthropic API key** (get one at console.anthropic.com)
4. The key is saved in your browser only — it's never sent anywhere except Anthropic's API

---

## Features

### Add Job (`/add`)
- Step-by-step animated form
- Paste any URL on the first screen → AI auto-fills all fields
- Two paths: **Open Application** (sent to a person/department) or **Job Description** (specific role)
- Upload your CV as PDF
- Back / Skip on every optional step
- Summary strip shows what you've entered as you go

### Tracker (`/tracker`)
- Full table of all applications
- Toggle columns: Role, Location, Work type, Salary, Type
- Sort by date, company, etc.
- Applications auto-change from "Applied" to "Ghosted" after 6 months
- Click any row → open detail view

### Answer (`/answer`)
- Filtered view showing only Interview & Assessment applications
- Pulsing "Active" badge

### Application Detail (`/application/:id`)
- Full editable view of every field
- Click any field to edit inline
- **Scheduled Call** section appears when status is Interview or Assessment
- Interview Prep free-text area
- Download your submitted CV directly from here

### Stats (`/stats`)
- Total applications, answered, rejected, response rate
- Interviews, offers, ghosted counts
- Visual response rate bar
- Breakdown by status with bars
- Filter by: All time / Last 30 days / Last 3 months / Last 6 months

---

## Updating

If you deployed via GitHub, just push changes and Vercel auto-redeploys.

---

## File structure

```
job-tracker/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── Nav.jsx
│   │   └── Nav.css
│   ├── lib/
│   │   ├── supabase.js     ← DB client + helpers
│   │   └── ai.js           ← Anthropic API autofill
│   ├── pages/
│   │   ├── AddJob.jsx/css
│   │   ├── Tracker.jsx/css
│   │   ├── TrackerPage.jsx
│   │   ├── AnswerPage.jsx/css
│   │   ├── ApplicationDetail.jsx/css
│   │   ├── StatsPage.jsx/css
│   │   └── Settings.jsx/css
│   ├── App.js
│   ├── index.js
│   └── index.css           ← Design system / global styles
├── supabase-schema.sql     ← Run this in Supabase SQL editor
├── vercel.json
├── .env.example
└── package.json
```
