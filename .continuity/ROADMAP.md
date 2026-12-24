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
reconciled on 2026-11-29, re-verified against repository state on 2026-12-02
and again on 2026-12-24.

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

**Stage 5 — Company Workspace** — `Current`, in progress.

Stage 5 is **not** completed and must not be marked `Done`.

### Mandatory first step — completed

The STRICT READ-ONLY Explore of company domain models, existing company-related
API, and current company / lead interface surfaces was performed and reviewed
during the 2026-12-02 session. It is retained here as the approved entry
condition for Stage 5, not as an outstanding task.

### Approved Stage 5 slices

| Slice | Scope | Status |
|-------|-------|--------|
| 5.1 | Company Workspace backend read model, read-only | Implemented; independent static review `PASS WITH NOTES`; runtime QA `PASS`; **accepted by the owner on 2026-12-24** |
| 5.2 | Company Workspace frontend route `/companies/:companyId` | Not started; not authorized |
| 5.3 | Wiring the existing assessment and start-work write capabilities | Deferred; requires separate owner approval |

Slice 5.1 is **accepted** by the owner as of 2026-12-24, on the basis of the
independent static review and the completed runtime QA.

That acceptance applies to the current development stage only. It is **not** a
production authorization: the production prerequisites recorded in
`.continuity/HANDOFF.md` remain open.

Stage 5 as a whole remains `Current` and must not be marked `Done`.

Do not implement slice 5.2 or 5.3 until the owner approves that scope explicitly.
The next step is preparing the slice 5.2 implementation, and it may start only
after the accepted backend has been integrated into the main branch and the owner
has given a separate authorization. Conceptual UI/UX design for slice 5.2 may
proceed.

### Owner-approved Stage 5 product boundaries

- Dedicated backend-driven Company Workspace, separate from the LocalStorage leads path
- Company identity plus the three independent status dimensions: assessment,
  interaction stage, work state
- Company contact points; contact persons with person-linked contact points; knowledge
- `USER_INFO` knowledge included in Workspace v1
- Five knowledge groups; original type and verification status preserved
- No new write operations in v1
- Existing `/leads` screen and LocalStorage CRM unchanged
- Companies list and Search navigation into the Workspace: deferred
- Recommendations, decisions, tasks, interactions, outcomes and history: deferred

### Owner-approved Company Workspace visual concept

Approved by the owner on 2026-12-24 as the visual direction for the Workspace
screen:

- The next action is the main semantic accent of the screen
- Knowledge is the central area
- A short company description is present
- Contacts are present
- Internal working tabs organize the screen
- No duplication of account and settings surfaces

This visual concept describes the full version of the screen. It does **not**
extend the previously agreed read-only scope of slice 5.2: the v1 screen stays
read-only, with no new write controls.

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
