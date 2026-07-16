# External Integrations

**Analysis Date:** 2026-07-16

## Summary

**This is a local-only application with ZERO external service dependencies.** All state lives in the browser; no backend, no API calls, no cloud services.

## APIs & External Services

**None.** The app is fully self-contained:
- No remote API calls
- No third-party SDKs or API clients
- No webhooks in or out

## Data Storage

**Databases:**
- None. Uses browser localStorage only (in-memory on server during Next.js SSR)
  - Storage mechanism: Zustand `persist` middleware → `localStorage`
  - Seam location: `src/store/useProgramStore.ts`
  - Data persisted: Single `Program` object (current week, lift sessions, runs, targets)

**File Storage:**
- None. App is read-only (no file uploads)

**Caching:**
- Browser cache only (static assets, no HTTP caching strategy)

## Authentication & Identity

**Auth Provider:**
- None. No user accounts, no multi-user support

## Monitoring & Observability

**Error Tracking:**
- None (dev console errors only)

**Logs:**
- None (dev console only)

**Analytics:**
- None

## CI/CD & Deployment

**Hosting:**
- Vercel (push to `master` → auto-deploy)
- No deployment configuration files (Vercel auto-detects Next.js)

**CI Pipeline:**
- None configured
- Manual local checks required: `npm test`, `npm run build`, `npm run lint` must pass before commit

## Environment Configuration

**Required env vars:**
- None

**Secrets location:**
- Not applicable (no backend, no secrets)

## Fonts & Typography

**External Resource:**
- Google Fonts (Geist Sans, Geist Mono)
  - Loaded via Next.js `next/font/google` (auto-optimized, no external CDN)
  - Fonts: locally hosted after build

## PWA & Installation

**Web Manifest:**
- `src/app/manifest.ts` → auto-published to `/manifest.webmanifest`
- Installable via "Add to Home Screen" (Chrome, Safari, Android)
- Icons: `public/icon-192.png`, `public/icon-512.png`, `public/icon-512-maskable.png`
- Display: standalone (fullscreen, no browser chrome)

## Webhooks & Callbacks

**Incoming:**
- None

**Outgoing:**
- None

## Health Notes

✓ **Zero external dependencies** = Zero integration surface = Zero API failures
✓ **All state in browser** = Works offline once installed as PWA
✓ **No secrets** = Safe to commit, no credential leaks possible
✓ **localStorage persistence** = Simple seam to swap for cloud backend later

---

*Integration audit: 2026-07-16*
