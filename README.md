# Signal Desk

Mobile-first dark-theme **React + TypeScript + Vite + Tailwind CSS v4** Progressive Web App (PWA) evolved from *Dip Notifier*.

## Features

1. **Strategies Manager** — Create, edit, and archive reusable strategies supporting:
   - **Price / Drawdown Rule** (anchor, drawdown %, optional bounce confirmation)
   - **Indicator / Threshold Spec** (RSI, EMA 20/50, VWAP Dev, MACD, Supertrend + timeframe + operator)
   - **Webhook / Manual Signal** (source label, webhook key slug, payload contract note)
   - Side bias (`BUY`, `SELL`, `BOTH`) and configurable cooldown minutes.
2. **Scripts & Bindings** — Track symbols across markets (`NSE`, `BSE`, `NASDAQ`, `NYSE`, `CRYPTO`, `FOREX`) with notes, attach multiple strategies per script, and inspect `Active`, `Triggered` (with live cooldown countdown), and `Paused` states with one-tap re-arm and quick simulate.
3. **Signal Broadcast & Feed** — Live chronological Buy/Sell timeline with:
   - **Curator view**: *Simulate / Dispatch Signal* sheet with cooldown guard/override.
   - **Subscriber view**: Per-script and per-strategy mute toggles + hide-muted filter.
4. **PWA & Push Readiness** — `public/manifest.json`, `public/sw.js` (app-shell cache, Web Push `push` listener, `notificationclick` focus routing, local test-alert bridge), **Enable Notifications** flow, **Send Test Alert** button, and an expandable live API contract log.

## Getting Started

```bash
cd signal-desk
npm install
npm run dev
```

To type-check and build for production:

```bash
npm run build
```

## API Contract Stubs

By default, `src/api/client.ts` runs against `localStorage`-persisted contract stubs (`src/api/stubs.ts`). Set `VITE_API_MODE=live` and `VITE_API_BASE_URL` to connect to a live backend implementing:

- `GET / POST / PATCH /api/strategies`
- `GET / POST / PATCH / DELETE /api/scripts`
- `GET / POST / PATCH / DELETE /api/bindings`
- `GET /api/signals` & `POST /api/signals/dispatch`
- `POST /api/push/subscribe`
