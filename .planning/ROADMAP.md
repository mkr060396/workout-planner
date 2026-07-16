# Roadmap: Weekly Workout Planner — Real Logging (Milestone 1)

## Overview

The app already generates sensible weeks and guides a user set-by-set through a
workout, tracking simple "done" progress. This milestone turns that check-off
into **real data**: the actual weight and reps performed per set, kept
optional so the fast loop never slows down. Once that data exists, a second
phase gives it somewhere to live after the workout ends — a simple history so
past sessions and what was actually logged aren't lost the moment the next
week is generated.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Set Logging** - Log actual weight/reps per set during a guided workout, optionally, with persistence and back-compat
- [ ] **Phase 2: Workout History** - Snapshot completed workouts and let the user browse/open past sessions

## Phase Details

### Phase 1: Set Logging
**Goal**: During a guided workout, the user can record the actual weight and reps performed per set — without it ever being required — and that data survives reload/resume and doesn't break existing saved programs.
**Mode:** mvp
**Depends on**: Nothing (first phase of this milestone; builds on the existing active-workout feature)
**Requirements**: LOG-01, LOG-02, LOG-03, LOG-04, LOG-05, LOG-06
**Success Criteria** (what must be TRUE):
  1. User can enter the weight and reps actually used for a set while working through the guided active workout
  2. A set can still be marked done without entering any numbers — logging never blocks completing a set
  3. Logged weight/reps survive closing and resuming a workout, and a full page reload
  4. Logged weight/reps are visible in the active-workout view during the session, and summarized on the day card afterward
  5. A program saved before this feature existed still loads without error, with no logged data assumed
**Plans**: TBD
**UI hint**: yes

### Phase 2: Workout History
**Goal**: The user can look back at completed workouts — when they happened and what was actually logged — instead of that data disappearing once the week moves on.
**Mode:** mvp
**Depends on**: Phase 1 (needs per-set logged data to snapshot)
**Requirements**: HIST-01, HIST-02, HIST-03
**Success Criteria** (what must be TRUE):
  1. Completing a guided workout saves a snapshot (date, focus, exercises, logged sets) to a history store
  2. User can view a list of past completed workouts
  3. User can open any past workout from that list and see its logged details (weight/reps per set)
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Set Logging | 0/TBD | Not started | - |
| 2. Workout History | 0/TBD | Not started | - |
