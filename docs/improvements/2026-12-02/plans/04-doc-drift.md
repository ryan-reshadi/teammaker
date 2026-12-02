# Reconcile the README with the current tree

**Status:** implemented · **Severity:** S4 · **Confidence:** confirmed · **Effort:** S

## Problem

The data model in the README is the map contributors use before reading the
schema. It omits `groups.owner_email` and the `users` / `user_identities` tables
that the Google sign-in rewrite added, so the documented model and the tables the
code reads disagree. The live-updates section also predates realtime presence.

## Evidence

- `src/worker/db.ts:19` (`owner_email`), `:222-240` (`users`,
  `user_identities`), neither present in the README's schema block.
- `README.md` "Live updates" describes only revision polling.

## Desired behaviour

The schema block matches `db.ts` column for column, and the live-updates section
explains the room, presence and the polling fallback, including that Vercel has
no realtime.

## Changes

- `README.md` — schema block, live-updates bullet, limits list.
- This plan and [findings](../findings.md) record the rest.

## Verification

Read the block against `db.ts`; `bun test` for the suite.
