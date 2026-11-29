# Development Handoff

## Format

- Format version: `continuity-handoff/v1`
- Document role: session handoff snapshot for safe resume
- Not a live dashboard: re-verify git before treating this as current

## Source authority

Distinguish clearly:

- **Owner-approved decisions** — only statements explicitly confirmed by the project owner
- **Repository facts** — observable git/code/docs state at verification time
- **Agent conclusions** — derived analysis; not automatically owner-approved
- **Unverified items** — listed in “Not verified in this snapshot”

Do not label a statement as owner-approved without confirmation.
If this file conflicts with `ROADMAP.md`, owner decisions, or repository facts, stop and ask the owner.

## Snapshot freshness rules

When resuming, distinguish:

- **Verified base SHA** — last owner-confirmed / inspected product baseline
- **Product-code state** — whether application/backend/product files changed
- **Continuity-only documentation changes** — changes limited to `.continuity/`
- **Current HEAD** — `git rev-parse HEAD` at re-check time

A HEAD change caused **only** by continuity documentation must **not** automatically
mark the product context stale. Inspect the actual diff.

Do not write into this file the SHA of a commit that has not been created yet.

## Morning Resume protocol

Morning Resume is a **READ-ONLY** operation.

The agent must:

1. re-check git and continuity files;
2. assess whether this snapshot is still valid;
3. propose the next step from the active queue;
4. wait for owner permission before executing work.

Do **not** execute the next task automatically during Morning Resume.

## Snapshot metadata

- Last verified at: `2026-11-29` (Continuity Storage Implementation; git re-checked before write)
- Project: `AI Lead Hunter`
- Branch at verification: `cursor/continuity-storage-v1-1318` (created from `main`)
- Verified base SHA (full): `04835edd3af10e1093ef35f0c8a6ff4cf0c70594`
- Verified base SHA (short): `04835ed` — `fix(security): restrict backend to local loopback`
- Current HEAD at file creation (full): `04835edd3af10e1093ef35f0c8a6ff4cf0c70594`
- Product-code state at verification: unchanged relative to verified base SHA
- Continuity-only documentation state at file creation (historical): `.continuity/ROADMAP.md`
  and `.continuity/HANDOFF.md` created on the feature branch and left uncommitted pending
  pre-commit review
- Continuity-only documentation state before this authorized local commit: owner confirmed
  both files; one local commit authorized; push/PR/merge still separately required
- Working tree expectation before this authorized local commit: dirty only with the two
  continuity files (plus this metadata correction in HANDOFF.md)
- Stash at preflight: empty
- Worktrees at preflight: single worktree
- Ahead/behind vs local `origin/main` at preflight on `main`: `0 / 0`

## Current stage

- Roadmap stage: **5. Company Workspace** (`Current`) — owner-approved
- Mandatory first step: **STRICT READ-ONLY Explore** of company models, API, and UI
- Implementation of Company Workspace: **not started / not approved yet**

## Last confirmed results

### Owner-approved decisions

- 2026-11-25 working session: Relevance MVP completed
- 2026-11-25 working session: next product stage is Company Workspace
- 2026-11-25 working session: first step is STRICT READ-ONLY Explore
- 2026-11-25 / reconciled 2026-11-29: approved stage sequence 1–7
- 2026-11-29: Continuity Storage Design approved with required corrections
- 2026-11-29: permission granted to create only `.continuity/ROADMAP.md` and
  `.continuity/HANDOFF.md` on branch `cursor/continuity-storage-v1-1318`
- 2026-11-29 (historical): after file creation, pre-commit review awaited owner
  confirmation; commit/push/PR were not yet authorized
- 2026-11-29: owner confirmed ROADMAP.md and HANDOFF.md contents, stages 1–7,
  current stage Company Workspace, and mandatory STRICT READ-ONLY Explore
- 2026-11-29: owner authorized **one local commit only** for the two continuity
  files; push, PR, and merge still require separate approval

### Repository facts (historical and current)

- 2026-11-25 product tip: `04835ed` Security Loopback on `main`
- 2026-11-29 preflight: HEAD matched `04835edd3af10e1093ef35f0c8a6ff4cf0c70594`; clean tree on `main`
- 2026-11-29: branch `cursor/continuity-storage-v1-1318` created from that HEAD
- 2026-11-29: continuity files created; product code / `AGENTS.md` / `README.md` not modified by this change set intent
- Backend Company model exists with independent `assessment`, `interactionStage`, `workState`
- Company API exists for list / assessment update / start-work
- Today and Recheck flows exist and were treated as completed stages
- No dedicated Company Workspace UI found; leads UI still uses LocalStorage path

### Agent conclusions

- Dual LocalStorage-leads vs backend-Company path is a Stage 5 Explore concern
- Continuity storage should remain two files unless the owner expands the design

## Next queue (max 3)

Completed continuity-storage introduction is **not** in the active queue.
Historical note: on 2026-11-29 the storage files were created, then reviewed; owner
confirmed contents and authorized one local commit only (push/PR/merge still separate).

### 1) Company Workspace — STRICT READ-ONLY Explore

- Stage: 5. Company Workspace
- First step: Map company domain models, existing company API routes/use cases,
  and current UI surfaces (`Lead*` / absence of workspace)
- Done when: Explore summary exists (what exists / what is missing / proposed
  first write-slice boundaries), with no implementation code changes made
- Owner approval needed: yes, before any write implementation scope

### 2) Baseline verification — only before first Company Workspace write

- Stage: hygiene before Stage 5 implementation
- First step: after Explore + approved write scope, run package-appropriate
  checks (frontend test/build; backend typecheck/test/prisma validate as needed)
- Done when: checks are green or known failures are explicitly listed
- Owner approval needed: not for running checks; yes for broad unrelated fixes

## Risks and blockers

- Dual data path: LocalStorage leads UI vs backend Company model/API
- Backend API has tenant `businessId` in paths but no Auth/Membership yet (Stage 6)
- CI currently emphasizes frontend deploy; backend test gate is not equivalent
- Continuity files are authorized for one local commit on this feature branch;
  they are not on `main` and must not be pushed, PR’d, or merged without separate
  owner approval
- Stale open PR #1 (Cloud Agent notes) is docs drift; not part of Stage 5 queue

## Forbidden on the current stage

Do not do these until the owner explicitly changes roadmap/handoff:

- Implement Company Workspace UI/API beyond approved Explore
- Start Stage 6 Auth / Membership
- Start Stage 7 automatic recheck
- Start Research Agent / Full Voice MVP work as the active queue
- Assign deferred architecture directions new roadmap stage numbers
- Reorder or skip approved roadmap stages
- Invent missing stage details
- Edit `AGENTS.md` or `README.md` without separate owner approval
- Present this handoff as live repo state without re-checking git and the actual diff
- Auto-execute the next queue item during Morning Resume

## Document lifecycle

- Update `ROADMAP.md` only for owner-approved stage/status/product-direction changes
- Update `HANDOFF.md` at session wrap-up after owner agreement when the snapshot/queue changes
- Ordinary queue edits belong only in `HANDOFF.md`, not in `ROADMAP.md`

## Not verified in this snapshot

- Remote tip freshness without `git fetch`
- Local test/build execution results in this implementation session
- External trackers (for example Linear), if any
- Runtime health of Postgres/dev servers in the current environment snapshot
- SHA of the continuity commit before it exists (do not pre-write it)

## Required approvals

1. Owner review of continuity file contents: confirmed 2026-11-29
2. One local continuity commit: authorized 2026-11-29
3. Separate approval still required for push / merge / PR
4. After Explore: approve the first Company Workspace write scope
5. Separate approval required for any `AGENTS.md` / `README.md` edits

## Recommended agent mode

- Immediate next product step: **Ask mode** for STRICT READ-ONLY Explore
- Morning Resume: **Ask mode**, read-only; propose next step and wait
- Continuity local commit: authorized once for these two files; push/PR/merge still
  need separate owner authorization in **Agent mode** limited to that approval
- Company Workspace implementation: only after Explore review + write-scope
  approval, in **Agent mode** with that scope only
