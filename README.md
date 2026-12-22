# Audit Recommendation Tracking System (ARTS)

A university Information Systems Audit management web application built with **React**, **Vite**, **Tailwind CSS**, and **Supabase** to track audit findings, departmental ownership, deadlines, follow-up progress, and formatted Excel/print reports.

---

## Features

- **Supabase Authentication (Online Mode):** Email/password Sign In and Create Account.
- **Offline Demo Mode:** Local `localStorage`-backed mode with realistic sample data and a **Reset Demo Data** option for presentations without internet access.
- **Executive Dashboard:** Summary KPI cards (Total, Pending, In Progress, Completed, Overdue), visual distribution charts, and an open/overdue follow-up queue.
- **Recommendations Management:** Search, filter (Status, Department, Priority, Overdue), Add/Edit forms, inline status updates, and Delete confirmation.
- **Departments Management:** View, add, edit, and delete university departments with assigned recommendation counts.
- **Follow-up Reports:** Department-wise compliance summary, filterable register, print-ready layout, and multi-sheet **Excel (`.xlsx`)** export.

---

## Quick Start on Windows (`Start.bat`)

1. Make sure **Node.js (LTS)** is installed from [nodejs.org](https://nodejs.org/).
2. Configure your local environment file (see below) if you want Online Mode.
3. Double-click **`Start.bat`** in the project root folder.
   - Checks that Node.js and npm are installed.
   - Installs `node_modules` automatically if missing.
   - Avoids duplicate servers if port `5173` is already running.
   - Opens `http://localhost:5173/` in your default browser.

---

## Manual Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` from `.env.example` and enter your public Supabase project settings (never use `service_role` keys):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```
3. Start the development server:
   - **Command Prompt / Git Bash:** `npm run dev`
   - **Windows PowerShell:** `npm.cmd run dev`

---

## GitHub Pages Deployment

This repository includes an automated GitHub Actions workflow at `.github/workflows/deploy.yml` that builds and deploys the frontend directly to **GitHub Pages** whenever changes are pushed to `main`.

### Step 1: Add GitHub Repository Secrets

1. Open your repository on GitHub.
2. Go to **Settings** → **Secrets and variables** → **Actions**.
3. Click **New repository secret** and add these two secrets:
   - **`VITE_SUPABASE_URL`** — Your Supabase Project URL (e.g. `https://your-project-id.supabase.co`)
   - **`VITE_SUPABASE_ANON_KEY`** — Your Supabase public `anon` / `publishable` key

> **Security Note:** Never add your Supabase `service_role` key, database password, or `.env.local` to GitHub. Only the public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` belong in GitHub Actions secrets.

### Step 2: Enable GitHub Pages

1. In your GitHub repository, go to **Settings** → **Pages**.
2. Under **Build and deployment** → **Source**, select **GitHub Actions**.
3. Push to the `main` branch (or run **Actions** → **Deploy ARTS to GitHub Pages** → **Run workflow**).
4. Once complete, your site will be live at:
   `https://<your-github-username>.github.io/<your-repository-name>/`

### Step 3: Supabase Auth Redirect URL (Optional)

If you use email confirmation or redirects, add your GitHub Pages URL under **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**:
`https://<your-github-username>.github.io/<your-repository-name>/**`

---

## Available Scripts

- `npm run dev` — Start local development server
- `npm run build` — Build production bundle in `dist/`
- `npm run lint` — Run `oxlint` across source files
- `npm run preview` — Preview production build locally
