# PRIME — Nagi × Kiyotaka

A personal life-management PWA: tasks, Nagi (fitness + grooming), Kiyotaka (learning + reading), Study Room, calendar/outings, progress, daily reflection, and **Byte** (AI coach). React + Vite + TypeScript + Tailwind + Lucide. Dark/lime, mobile-first, installable on Android, works offline.

## Run locally (VS Code)
```bash
npm install
npm run dev          # http://localhost:5173  (service worker is disabled in dev)
npm run build        # typecheck + production build into dist/
npm run preview      # serve the production build at http://localhost:4173 (test PWA/offline here)
```
Use Node 20+. Open the folder in VS Code and run the commands in its terminal.

## Deploy to Vercel
1. Push this folder to a GitHub repo.
2. vercel.com → Add New → Project → import the repo. Framework: Vite (auto-detected; `vercel.json` is included).
3. Deploy. You get an HTTPS URL — required for installing the PWA.
4. (Optional) add Byte AI env vars, see below, then redeploy.

## Install on Android
1. Open your Vercel URL in **Chrome** on the phone.
2. Tap ⋮ → **Install app** (or **Add to Home screen**). Settings → "Install on your phone" also shows an Install button when Chrome offers it.
3. Launch **PRIME** from the home screen.

## Where your data lives
- Stored **only in this browser on this device** (IndexedDB; localStorage fallback). Saved automatically.
- **No cloud, no accounts, no sync.** A second device starts empty unless you import a backup.
- Clearing site data / uninstalling with data removal **erases everything**. Use Settings → Export JSON regularly; Import JSON restores it (validated before anything is replaced).

## Byte (AI) — configure later
Byte works in two modes:
- **Fallback (default, no setup):** Byte → "Use ChatGPT" shows a snapshot of your real data, a Copy button, and opens chatgpt.com. ChatGPT does **not** know your data; you paste it yourself.
- **Live chat:** a server endpoint `api/chat.ts` (Vercel Function) calls the AI provider. Keys stay on the server — never in the browser bundle.

Vercel → Project → Settings → Environment Variables:
| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` **or** `NVIDIA_API_KEY` | enables live Byte (NVIDIA: key from build.nvidia.com, default model `meta/llama-3.1-70b-instruct`) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | enables optional **cloud backup** (Settings → Cloud backup). Needs `BYTE_ACCESS_CODE` too. Table `public.prime_backup` with RLS on and no policies; only the server touches it. Keep a `prev` copy of the last overwritten version. |
| `BYTE_MODEL` | optional model override (defaults: `claude-sonnet-5-5` / `gpt-4o-mini`) |
| `BYTE_PROVIDER` | optional `anthropic`/`openai`/`nvidia` if several keys are set |
| `BYTE_ACCESS_CODE` | **recommended**: your endpoint is public, so this shared secret stops strangers spending your credits. Enter it once in the Byte tab. |

Redeploy after adding. Locally: copy `.env.example` to `.env`, fill a key, `npm run dev` (the dev server serves `/api/chat` too). Each message can include a text snapshot of your PRIME data; a checkbox in the Byte tab turns that off. The provider costs money per message — that's their pricing, not PRIME's.

## Known limitations
- Reminders only fire while the app is open/alive (no push server).
- Live Byte needs the deployed backend and internet; everything else works offline.
- No cross-device sync (see above). Chat replies render as plain text.
- `npm run preview` has no `/api`, so Byte shows fallback mode there (the 404 for `/api/chat` in the console is that probe).

## Structure
`src/pages` (screens) · `src/features` (tasks, fitness, learning, study, calendar, reflection) · `src/lib` (store, IndexedDB, stats, validation, summary) · `api/` (server) · `public/` (manifest, service worker, icons).

## Ego (focus, rank, weekly evaluation)

- **Declaration**: one sentence plus up to 3 rules. It opens the app every time (intro).
- **Focus mode**: full-screen timer (1–180 min), timestamp-based so it survives reloads, keeps the screen awake where supported. Only real minutes are logged; an early stop logs what ran, under a minute logs nothing.
- **Weekly rank**: Unranked → Reserve → Challenger → Striker → Egoist → Monster, from a transparent, capped points tally of what you actually did (Mon–today). Nothing is ever subtracted; rest days and skipped workouts cost nothing. "How points work" on the Ego page shows every part.
- **Evaluation**: a match-report reveal of the week with the weakest area (rule-based, no AI) and one next move.
