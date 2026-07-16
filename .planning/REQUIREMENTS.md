# Requirements: Weekly Workout Planner — Real Logging

**Defined:** 2026-07-16
**Core Value:** Fast week generation (logging must not slow the plan → do → done loop)

## v1 Requirements

Milestone 1 — real logging. Each maps to a roadmap phase below.

### Logging (per-set weight + reps)

- [ ] **LOG-01**: During a guided workout, the user can enter the actual **weight** used for each set
- [ ] **LOG-02**: During a guided workout, the user can enter the actual **reps** done for each set
- [ ] **LOG-03**: Logged values persist with the program (localStorage) and survive reload / resume
- [ ] **LOG-04**: The logging data model is **back-compatible** — existing saved programs (no logs) still load without error
- [ ] **LOG-05**: Logged weight/reps are shown back to the user (in the active-workout view and in the day-card summary)
- [ ] **LOG-06**: Logging is optional per set — a set can still be marked done without entering numbers (keeps the fast loop intact)

### History

- [ ] **HIST-01**: When a workout is completed, a snapshot (date, focus, exercises, logged sets) is saved to a history store
- [ ] **HIST-02**: The user can view a list of past completed workouts
- [ ] **HIST-03**: The user can open a past workout and see its logged details

## v2 Requirements

Deferred — tracked, not in this roadmap.

### Runs

- **RUN-01**: Log the actual distance/time done for a run vs the planned value

### Effort

- **RPE-01**: Optional RPE (effort rating) and/or short note per set or exercise

## Out of Scope

| Feature | Reason |
|---------|--------|
| Multi-week / progressive blocks | Separate future milestone; builds on this logging layer |
| Accounts + cloud sync | Separate future milestone; pivots the app away from local-only (backend + auth) |
| Rest timer between sets | Parked follow-up to the guided workout; unrelated to logging |
| Exporting logs (CSV, share) | Not needed for a personal, single-user app yet |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| LOG-01 | Phase 1 | Pending |
| LOG-02 | Phase 1 | Pending |
| LOG-03 | Phase 1 | Pending |
| LOG-04 | Phase 1 | Pending |
| LOG-05 | Phase 1 | Pending |
| LOG-06 | Phase 1 | Pending |
| HIST-01 | Phase 2 | Pending |
| HIST-02 | Phase 2 | Pending |
| HIST-03 | Phase 2 | Pending |

**Coverage:**
- v1 requirements: 9 total
- Mapped to phases: 9
- Unmapped: 0 ✓

---
*Requirements defined: 2026-07-16*
*Last updated: 2026-07-16 after initial definition*
