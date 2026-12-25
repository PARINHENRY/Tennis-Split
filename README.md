# 🏓 Tennis Split — shared expense tracker (PWA)

Calendar-first React + Vite + Tailwind PWA for a casual table tennis group. Data lives in a Google Sheet via a Google Apps Script Web App (free). Balances are **never stored** — they are derived on the client from sessions, in integer paise, with a strict zero-sum split.

## Setup (5 steps)

1. Create a new Google Sheet. Open **Extensions → Apps Script**.
2. Replace the editor contents with [`apps-script/Code.gs`](apps-script/Code.gs) and save. (`Players` and `Sessions` tabs are created automatically on first use.)
3. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone**. Authorize when prompted, then copy the Web App URL (ends in `/exec`).
4. Put the URL in `DEFAULT_APPS_SCRIPT_URL` in `src/config.js` so every device connects automatically (a build-time `VITE_APPS_SCRIPT_URL` in `.env` still takes precedence; there is no in-app override).
5. `npm install` then `npm run dev` (or `npm run build` and host `dist/` on any HTTPS static host). On the phone use **Add to Home Screen**.

> After editing `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the same URL is updated.
> The Web App URL is effectively the shared password: anyone holding it can read/edit the data. Share it only with the group.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm run preview` | Production build (with service worker + manifest) / preview |
| `npm run icons` | Regenerate PNG icons in `public/` |
| `npm run test:math` | Zero-sum / rounding checks for `balanceUtils.js` |

## Layout

- `src/utils/balanceUtils.js` — pure paise math (split, balances, ranking, history)
- `src/api/sheetsApi.js` — GET/POST (text/plain, no preflight) + localStorage cache/URL
- `src/hooks/useSheetData.js` — cache-first load, background sync, optimistic writes with rollback
- `src/components/` — `CalendarGrid`, `DayDrawer`, `SessionModal`, `WhoPaysTodayModal`, `PlayerLeaderboard`, `PlayerHistoryModal`, `SettingsModal`
- `apps-script/Code.gs` — backend (validates integer paise and that paid amounts sum to total; uses a script lock)

## Notes / limits

- Remainder paise in uneven splits (e.g. ₹500/3) are assigned one each to a per-session deterministic rotation, so the sum of shares always equals the total.
- Offline-first writes: every add/edit/delete is applied locally at once and stored in a persistent FIFO queue (`ttx.pendingSyncQueue.v1`). It flushes on load, on reconnect, on tab focus and on the Sync button. Each op carries a client-generated id and the backend upserts by id (duplicate retries are harmless; deleting a missing session succeeds). If the server rejects an op (validation), it is dropped with a visible message so it cannot block the queue.
- After changing `Code.gs`, redeploy a new version (the player/session upsert behaviour is required for safe retries).
- Last write wins if two people edit the same session at once.

- Family groups: set an optional family on a player (Manage players ⟶ users icon, or when adding a player). Leaderboard and Who-pays-today net family balances together; costs are still split per individual. Players gets a amilyGroup column (an existing sheet is migrated automatically); redeploy Code.gs as a new version.
- Session payer: Add Session defaults to One player paid all; switch to Split payment for custom amounts (each row also has a quick Paid all button).
