# Development Roadmap

## Purpose

This document is the canonical product-stage roadmap for AI Lead Hunter continuity.

It records the approved stage sequence, stage statuses, and the current stage.
It does not replace architectural, testing, security, or git-process rules.

For architecture, domain semantics, testing, secrets, and agent working rules, see `AGENTS.md`.

## Source authority

Distinguish clearly:

- **Owner-approved decisions** — only statements explicitly confirmed by the project owner
- **Repository facts** — observable git/code/docs state
- **Agent conclusions** — derived analysis; not automatically owner-approved
- **Unverified items** — not checked in the current session

Do not label a statement as owner-approved without confirmation.
If this file conflicts with owner decisions or repository facts, stop and ask the owner.

## Approved stage sequence

Source: project owner confirmation from the 2026-11-25 working session,
reconciled on 2026-11-29.

| # | Stage | Status |
|---|-------|--------|
| 1 | Architecture, database, and domain models | Done |
| 2 | Today | Done |
| 3 | Relevance / Recheck and manual verification | Done |
| 4 | Local integration and Security Loopback | Done |
| 5 | Company Workspace | Current |
| 6 | Auth / Membership | Queued |
| 7 | Automatic recheck | Queued |

Status vocabulary used in this file:

- `Done` — stage accepted as completed by the project owner
- `Current` — active stage for development continuity
- `Queued` — approved later stage; do not start early without owner approval

## Current stage

**Stage 5 — Company Workspace**

### Mandatory first step

STRICT READ-ONLY Explore of:

- company domain models;
- existing company-related API;
- current company / lead interface surfaces.

Do not implement Company Workspace features until the Explore result is reviewed
and the first write scope is approved by the project owner.

## Deferred directions

These may appear in `AGENTS.md` or older product docs, but they are **not** the
current continuity queue unless the owner explicitly reprioritizes them.

Do **not** assign them new roadmap stage numbers.

- Auth / Membership (Stage 6)
- Automatic recheck (Stage 7)
- Research Agent prototype
- Full Voice MVP
- Broad AI provider abstraction refactor
- Full RU/EN localization completion
- README modernization beyond continuity needs
- Unrelated CRM expansion
- Structured-decision layer (Decisions API or equivalent)
- AI/service layer independent of a specific AI provider
- Mandatory Security Review before production

## Document lifecycle

- Update `ROADMAP.md` only when the owner approves a change to stages, stage
  statuses, or product-direction decisions.
- Do **not** update `ROADMAP.md` merely because the handoff queue changed.
- Session queue and snapshot details belong in `.continuity/HANDOFF.md`.

## Change control

1. Do not invent missing stage details.
2. Do not reorder, skip, split, or merge approved stages without owner approval.
3. Do not mark a stage `Done` or `Current` without owner confirmation.
4. After owner approval of a stage/status/product decision change, update this
   file in the same continuity change set as `HANDOFF.md` when needed for
   consistency.
5. If this file conflicts with git/history/code, stop and reconcile with the owner.
   Repository facts and owner decisions outrank an outdated roadmap text.

## Related documents

- `AGENTS.md` — architecture, domain, testing, secrets, agent process
- `.continuity/HANDOFF.md` — session handoff snapshot and next queue (max 3)
