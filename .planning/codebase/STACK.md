# Technology Stack

**Analysis Date:** 2026-07-16

## Languages

**Primary:**
- TypeScript 5.x - Full application (types enforced with strict mode)

## Runtime

**Environment:**
- Node.js v24.13.0 (current development version; no pinned .nvmrc)

**Package Manager:**
- npm v11.6.2
- Lockfile: `package-lock.json` (present)

## Frameworks

**Core:**
- Next.js 16.2.10 - App Router, server/client components, built-in font system
- React 19.2.4 - UI rendering (all interactive components are "use client")
- React DOM 19.2.4 - DOM binding

**Testing:**
- Vitest 4.1.10 - Unit test runner (`npm test`)

**Build/Dev:**
- Tailwind CSS 4.x - Utility-first styling with PostCSS integration
- @tailwindcss/postcss 4.x - Tailwind's PostCSS processor

**Linting:**
- ESLint 9.x - Code quality with Next.js presets (core-web-vitals + TypeScript)

## Key Dependencies

**State Management:**
- Zustand 5.0.14 - Client-side state store with `persist` middleware
  - Purpose: Single source of truth (active `Program`), transparent localStorage persistence
  - Why: Minimal boilerplate, no provider wrap, clean storage seam for future cloud backend swap

**Date Handling:**
- date-fns 4.4.0 - Date utilities (scheduling, formatting weekdays)

**UI Utilities:**
- Next.js built-in font system - Google Fonts (Geist Sans, Geist Mono) loaded via `next/font/google`

## Configuration

**Environment:**
- No environment variables required (local-only app; no backend secrets)
- No `.env` files present
- PWA metadata hardcoded in `src/app/manifest.ts` (app name, icons, colors)

**Build:**
- `tsconfig.json`:
  - Target: ES2017
  - Module: esnext (via bundler module resolution)
  - Strict mode enabled
  - Path alias: `@/*` → `src/*`
  - JSX: react-jsx (modern React 19)

- `next.config.ts`:
  - Empty config (all defaults used; no custom optimizations or plugins)

- `vitest.config.ts`:
  - Mirrors `tsconfig` path alias (`@/*` → `src/*`) for test imports

- `eslint.config.mjs`:
  - Extends `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`
  - Overrides ignores to skip `.next/`, `out/`, `build/`, `next-env.d.ts`

## Platform Requirements

**Development:**
- Node.js 24.13.0 or compatible
- npm 11.6.2 or compatible
- No OS-specific dependencies (cross-platform)

**Production:**
- Deployment target: Vercel (auto-deploy on `master` push)
- PWA installable: Chrome, Safari, Android browsers supporting Web Manifest
- Browser requirement: ES2017 support (all modern browsers)

## Scripts

```bash
npm run dev      # Start Next.js dev server (http://localhost:3000)
npm run build    # Production build (must pass for commits)
npm start        # Run production server
npm test         # Run Vitest unit tests
npm run lint     # ESLint code quality check
```

---

*Stack analysis: 2026-07-16*
