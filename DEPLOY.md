# ZestRush Vercel Deployment

## 1) Project is now Vercel-ready
- Added serverless entrypoint: `api/index.ts`
- Added Vercel config: `vercel.json`
- Removed monorepo-only dependencies/config that would fail on Vercel
- Kept frontend + backend in one deployment

## 2) Push to GitHub
1. Commit and push this project to a GitHub repository.
2. Make sure `public/`, `src/`, `api/`, `package.json`, and `vercel.json` are pushed.

## 3) Create project in Vercel
1. Go to Vercel dashboard.
2. Click `Add New` -> `Project`.
3. Import your GitHub repository.
4. Framework preset: `Other`.
5. Root directory: keep as repository root (this folder).

## 4) Build settings in Vercel
- Build command: leave empty (or `npm run vercel-build`)
- Install command: `npm install`
- Output directory: leave empty
- Node.js version: `20.x`

This project uses `vercel.json` routes and serverless function runtime, so no custom output folder is needed.

## 5) Environment variables to add in Vercel
- `NODE_ENV=production`
- `LOG_LEVEL=info`
- `ANTHROPIC_API_KEY=...` (required only for `/api/chat` to use Claude)

Add these in:
- `Project` -> `Settings` -> `Environment Variables`
- Set for `Production` (and `Preview` if needed)

## 6) Deploy
1. Click `Deploy`.
2. After deploy, test:
   - `/healthz`
   - `/api/menu`
   - `/admin/login.html`
   - `/` (homepage)

## 7) Important serverless note
Current app data is in-memory (`src/lib/store.ts`). On Vercel serverless functions, memory is not persistent across cold starts/new instances.

That means:
- orders/users/messages/admin sessions can reset unexpectedly
- good for demo/testing
- not suitable for production data persistence

For production, move data/session storage to a real DB (e.g. Supabase/Postgres, Neon, MongoDB, Redis for sessions).
