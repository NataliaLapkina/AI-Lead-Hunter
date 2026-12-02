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

- Last verified at: `2026-12-02` (Stage 5.1 backend independent re-review; git re-checked before write)
- Project: `AI Lead Hunter`
- Repository: `NataliaLapkina/AI-Lead-Hunter`
- Canonical main SHA (full): `04835edd3af10e1093ef35f0c8a6ff4cf0c70594`
- Canonical main SHA (short): `04835ed` — `fix(security): restrict backend to local loopback`
- Verified base SHA (full): `04835edd3af10e1093ef35f0c8a6ff4cf0c70594` (unchanged; `main` is `0 / 0` vs `origin/main`)
- Continuity branch: `cursor/continuity-storage-v1-1318`
- Continuity branch HEAD (full): `2ea83b5c4411853f9a5b6ad967167a6ce38d8543` — `docs(continuity): add minimal roadmap and handoff storage`
- Continuity branch push state: **pushed**; `origin/cursor/continuity-storage-v1-1318` equals the local tip (`0 / 0`); one commit ahead of `main`; no PR, no merge
- Company Workspace feature branch: `feat/company-workspace-readonly-v1`
- Feature branch HEAD at verification (full): `d23bd17a47139d7c4ffa083de956a9f580ff3439`
- Feature branch push state: **pushed**; `origin/feat/company-workspace-readonly-v1` equals the local tip; two commits ahead of `main`; no PR, no merge
- Initial backend candidate (full): `258ab7e770557005fdbefce5ef92602ef6bb680a` — `feat(companies): add read-only company workspace backend`
- Latest backend candidate (full): `d23bd17a47139d7c4ffa083de956a9f580ff3439` — `test(companies): strengthen company workspace integration coverage`
- Candidate relationship: `d23bd17a` is the direct, single-parent descendant of `258ab7e7`; no history rewrite, no force push
- Product-code state at verification: Company Workspace read-only backend added on the feature branch only; `main` unchanged; no schema changes and no migrations
- Continuity-only documentation state at file creation (historical): `.continuity/ROADMAP.md` and
  `.continuity/HANDOFF.md` were created and left uncommitted pending pre-commit review
- Continuity-only documentation state now: both files are committed on
  `cursor/continuity-storage-v1-1318` and that branch is pushed to `origin`; the branch is
  not on `main` and must not be PR'd or merged without separate owner approval
- Stash at this verification: empty
- Worktrees at this verification: two — the primary checkout on `feat/company-workspace-readonly-v1`,
  plus one temporary auxiliary worktree used only to edit these two continuity documents without
  switching the primary branch. The auxiliary worktree is a local convenience, not repository state
  to preserve.
- Ahead/behind vs `origin/main` on `main` at this verification: `0 / 0`

## Current stage

- Roadmap stage: **5. Company Workspace** (`Current`, in progress) — owner-approved
- Mandatory first step (**STRICT READ-ONLY Explore**): completed and reviewed
- Slice **5.1 backend**: IMPLEMENTED — INDEPENDENT STATIC REVIEW PASSED WITH NOTES — RUNTIME QA PENDING
- Slice 5.1 is **not accepted**. Stage 5 is **not completed**.
- Slice **5.2 frontend**: not started and not authorized
- Slice **5.3 write wiring**: deferred, requires separate owner approval

## Last confirmed results

### Owner-approved decisions

Historical (continuity storage, 2026-11-25 / 2026-11-29):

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
  files; push, PR, and merge still required separate approval at that time
- Subsequently: the continuity branch was pushed to `origin`; PR and merge remain unapproved

Stage 5 (2026-12-02):

- Owner approval of the Company Workspace MVP scope
- Owner approval of the functional design and of the refined technical design
- Owner approval of the payload limits recorded below
- Owner authorization of a backend-only implementation with no write operations
- Owner authorization of the initial candidate commit and push to the feature branch
- Owner authorization of a test-only remediation after the independent review returned `FAIL`
- Owner authorization of the corrective commit and push
- Owner decision: `USER_INFO` knowledge is included in Workspace v1
- Owner decision: a separate frontend route `/companies/:companyId`, with entry points from
  Today and Recheck; the existing `/leads` screen and the LocalStorage CRM stay unchanged
- Owner decision: Companies list and Search navigation into the Workspace are deferred
- Owner decision: recommendations, decisions, tasks, interactions, outcomes and history are deferred
- Owner decision: a future write slice may wire the **existing** assessment and start-work
  capabilities, only after separate approval

### Completed Stage 5 activities

All of the following are completed. None of them constitutes runtime verification.

1. Development Continuity Recovery
2. STRICT READ-ONLY Explore
3. Functional design
4. Owner approval of the MVP scope
5. Technical design
6. Technical design refinement
7. Owner-approved payload limits
8. Backend-only implementation
9. Critical same-agent source review
10. Targeted test coverage improvements
11. Initial candidate commit and push (`258ab7e7`)
12. Independent static review: **FAIL** — CW-IR001 test assertion defect
13. Test-only remediation of the integration suite
14. Corrective commit and push (`d23bd17a`)
15. Independent static re-review: **PASS WITH NOTES**
16. No remaining verified blocking source findings

**Runtime QA has not been performed.** No test has been executed, no database has been
accessed, no server has been started, and no dependency has been installed in this
environment. Do not record any test as passed without evidence.

### Repository facts (historical and current)

- 2026-11-25 product tip: `04835ed` Security Loopback on `main`
- 2026-11-29 preflight: HEAD matched `04835edd3af10e1093ef35f0c8a6ff4cf0c70594`; clean tree on `main`
- 2026-11-29: branch `cursor/continuity-storage-v1-1318` created from that HEAD
- 2026-11-29: continuity files created; product code / `AGENTS.md` / `README.md` not modified by that change set
- 2026-12-02: `main` still at `04835edd…`; continuity branch still at `2ea83b5c…`, pushed
- 2026-12-02: feature branch holds exactly two commits over `main` (`258ab7e7`, then `d23bd17a`)
- 2026-12-02: the corrective commit `d23bd17a` touches exactly one file —
  `backend/tests/integration/getCompanyWorkspace.integration.test.ts` (+536 / −122);
  production source, the shared test helper, the Prisma schema, migrations, dependencies,
  lockfiles, frontend, CI, `AGENTS.md` and `README.md` are unchanged between the two candidates
- Backend Company model exists with independent `assessment`, `interactionStage`, `workState`
- Company API exists for list / assessment update / start-work
- Today and Recheck flows exist and were treated as completed stages
- No dedicated Company Workspace UI exists; the leads UI still uses the LocalStorage path
- Backend is bound to loopback `127.0.0.1` (`backend/src/server.ts`)
- Backend has no `lint` script; the frontend has a `lint` script but no ESLint configuration
- `backend/tsconfig.json` has `"include": ["src/**/*.ts"]`, so `npm run typecheck` does **not**
  cover files under `backend/tests/`
- Stale open PR #1 (`cursor/cloud-agent-env-notes-35db`, Cloud Agent notes) is docs drift and is
  not part of the Stage 5 queue
- No PR exists for the feature branch or for the continuity branch

### Agent conclusions

- The dual LocalStorage-leads vs backend-Company path remains a Stage 5 concern; slice 5.1
  deliberately did not change the leads path
- Static review can confirm contract shape and assertion correctness, but it cannot substitute
  for the runtime items listed under “Runtime QA pending”
- Continuity storage should remain two files unless the owner expands the design

## Next queue (max 3)

The continuity-storage introduction is complete and is **not** in the active queue.

### 1) Stage 5.1 — LOCAL BACKEND QA on candidate `d23bd17a`

- Stage: 5. Company Workspace, slice 5.1
- First step: recover the remote feature branch on the local Windows machine, verify the exact
  candidate SHA and a clean working tree, then follow the proposed QA sequence recorded below
- Done when: every QA step has recorded evidence, or each failure is explicitly listed with output
- Owner approval needed: yes, for preparing the isolated test database, and yes for the optional
  CW-RR001 test addition

### 2) Stage 5.1 — owner backend acceptance decision

- Stage: 5. Company Workspace, slice 5.1
- First step: review the QA evidence from queue item 1 together with the recorded findings
- Done when: the owner explicitly accepts or rejects the backend slice
- Owner approval needed: this item *is* the owner decision; the agent must not self-accept

### 3) Stage 5.2 — conceptual Company Workspace UI/UX design only

- Stage: 5. Company Workspace, slice 5.2
- First step: conceptual design of the `/companies/:companyId` screen against the recorded
  backend contract; no implementation, no new write controls
- Done when: a reviewed design proposal exists with no frontend code changes
- Owner approval needed: not for conceptual design; yes, separately, for any implementation,
  and implementation additionally requires backend acceptance first
- Note: this item may proceed independently of runtime QA

## Stage 5.1 backend contract

Recorded by read-only inspection of the committed candidate `d23bd17a`, not from summaries.

### Endpoint

```
GET /api/v1/businesses/:businessId/companies/:companyId/workspace
```

Success: `200` with a single `data` envelope. The `data` object has exactly five keys:

- `company`
- `companyContactPoints`
- `contacts`
- `knowledge`
- `limits`

### DTO contract

`company` — 12 fields: `id`, `name`, `website`, `niche`, `city`, `region`, `country`, `size`,
`assessment`, `interactionStage`, `workState`, `updatedAt` (ISO-8601 UTC string). The three
independent status dimensions are exposed separately and are never merged.

`companyContactPoints` — array of contact-point DTOs, 8 fields each: `id`, `type`, `value`,
`verificationStatus`, `isPrimary`, `sourceType`, `sourceLabel`, `sourceUrl`.

`contacts` — array of contact DTOs, 4 fields each: `id`, `name`, `position`, `contactPoints`,
where `contactPoints` holds person-linked contact-point DTOs of the same 8-field shape.

`knowledge` — exactly five groups, each an array of knowledge-item DTOs:

- `confirmed`
- `observations`
- `aiInferences`
- `userInfo`
- `needsVerification`

Knowledge-item DTO — 9 fields: `id`, `content`, `type`, `verificationStatus`, `sourceType`,
`sourceLabel`, `sourceUrl`, `obtainedAt`, `lastCheckedAt`.

`limits` — four `LimitMeta` objects (`companyContactPoints`, `contacts`, `personContactPoints`,
`knowledge`), each with `total`, `returned`, `truncated`, where `truncated = total > returned`.

Internal ownership and bookkeeping columns are never exposed: `businessId`, `companyId`,
`contactId`, `createdAt`, `interactionId`, `normalizedValue`, `note`, `origin`, `originUrl`,
`outcomeId`, `previousKnowledgeId`, and `updatedAt` on anything other than `company`.

### Knowledge grouping semantics

All four knowledge types are supported: `FACT`, `OBSERVATION`, `AI_INFERENCE`, `USER_INFO`.
All four verification statuses are supported: `VERIFIED`, `NEEDS_VERIFICATION`, `ASSUMPTION`,
`OUTDATED`.

- `verificationStatus` takes priority for non-`VERIFIED` rows: `NEEDS_VERIFICATION`,
  `ASSUMPTION` and `OUTDATED` all route to `needsVerification`
- `VERIFIED` rows are bucketed by type: `FACT` → `confirmed`, `OBSERVATION` → `observations`,
  `AI_INFERENCE` → `aiInferences`, `USER_INFO` → `userInfo`
- Every eligible item appears in exactly one group
- The original type and the original verification status are always preserved in the payload;
  **`AI_INFERENCE` never becomes `FACT`**
- Relative order inside each group follows `createdAt ASC, id ASC`. The grouped payload is
  deliberately **not** a globally chronological sequence once the groups are concatenated
- This grouping is Workspace-specific and must not be reused for Search detail grouping

### Approved error and accessibility behavior

- Unknown business → `404` with `{ "error": { "code": "BUSINESS_NOT_FOUND", "message": "Business not found.", "details": {} } }`
- Unknown company → `404` with `{ "error": { "code": "COMPANY_NOT_FOUND", "message": "Company not found.", "details": {} } }`
- A company belonging to another business → byte-identical to the unknown-company response,
  so cross-tenant existence is not observable
- The business is checked before the company
- A `NOT_STARTED` company **is** accessible in the Workspace and returns empty collections with
  zeroed limit metadata. This differs on purpose from the Today list, which excludes `NOT_STARTED`.

## Stage 5.1 approved payload limits

Owner-approved exact values:

| Collection | Limit |
|------------|-------|
| Company contact points | 10 |
| Contact persons | 10 |
| Person contact points per contact | 5 |
| Person contact points globally | 50 |
| Knowledge items | 100 |

These are **API response limits, not database storage limits.** Storage is unbounded; only the
Workspace payload is bounded. Truncation is always reported through `LimitMeta`, never silently.

Product principle to preserve: **quality and relevance of information over quantity.** The future
Research Agent should prioritize relevant decision-makers and reliable contact channels rather
than accumulating contacts indiscriminately. Do **not** implement AI ranking now.

## Stage 5.1 architecture and safety properties

Recorded from the candidate source. These are design properties confirmed by static review; the
runtime items below remain unverified.

- Tenant and company scoped reads: every query filters on `businessId` and `companyId`
- Relation eligibility is evaluated **before** counting and before applying limits, so totals and
  truncation flags describe eligible rows only
- Deterministic ordering everywhere: company points by `isPrimary DESC, type ASC, id ASC`;
  contacts by `name ASC, id ASC`; knowledge by `createdAt ASC, id ASC`
- PostgreSQL orders enum columns by **declaration order**, not as text. `ContactPointType` is
  declared `EMAIL, PHONE, TELEGRAM, VK, WHATSAPP, OTHER` in both `prisma/schema.prisma` and the
  single init migration, so `type ASC` follows that order and not alphabetical order
- Person contact points are bounded **at the database level** via `ROW_NUMBER() OVER (PARTITION BY
  "contactId" ...)`, not in application code
- All raw SQL is parameterized; no string interpolation of user input
- No N+1: a fixed number of queries regardless of collection sizes
- One interactive transaction at `RepeatableRead` isolation provides a consistent snapshot across
  all reads, with no row locks and no mutations
- Accurate truncation metadata through `LimitMeta`
- No silent string truncation anywhere in the payload
- Optional relations are validated directly against `businessId` / `companyId`, and malformed or
  cross-scope references are excluded from both the payload and the totals
- Existing Search and Recheck grouping logic is untouched
- No schema changes and no migrations were introduced
- Backend remains bound to loopback `127.0.0.1`

**Tenant filtering is not user authorization.** The route takes `businessId` from the URL path and
performs no identity check. Auth / Membership remains a production blocker (Stage 6).

## Stage 5.1 review evidence and findings

- Initial candidate: `258ab7e770557005fdbefce5ef92602ef6bb680a`
- Corrective candidate: `d23bd17a47139d7c4ffa083de956a9f580ff3439`
- Independent static source review of `258ab7e7`: **FAIL** — CW-IR001, a deterministic test
  assertion mismatch: a flattened assertion over all five knowledge groups expected a globally
  chronological sequence, which contradicts the approved per-group ordering contract
- Remediation: test-only correction plus strengthened coverage; production implementation unchanged
- Independent static re-review of `d23bd17a`: **PASS WITH NOTES**

### Static remediation verified

- **CW-IR001** — flattened ordering assertion replaced by exact independent assertions for all
  five groups; malformed-exclusion and limit metadata assertions retained and strengthened
- **CW-IR002** — PostgreSQL enum declaration ordering covered for both the company-level and the
  person-linked contact point paths, with fixture ids deliberately inverted so type ordering is
  distinguishable from id ordering
- **CW-IR006** — run-scoped unique fixture identifiers with preserved relative ordering and
  preserved cleanup registration
- **CW-IR012** — exact DTO key allowlists asserted for every DTO, with internal ownership fields
  explicitly excluded
- **CW-IR013** — complete `404` error envelopes asserted, and the missing-company and
  foreign-business responses asserted indistinguishable
- **CW-IR004** — **static test coverage only**: exact UTC instants, null timestamps and
  millisecond precision are now asserted. The non-UTC timezone behavior is still unverified.

Exact-limit and overflow boundary coverage exists for all five approved limits. No previously
meaningful assertion was weakened; all ten original test cases are retained and two were added.

### Runtime QA pending — not verified

- **CW-R003 / CW-IR003** — Prisma 7 `RepeatableRead` interactive transaction compatibility with
  `@prisma/adapter-pg`
- **CW-R004** — shared test cleanup regression across the other backend suites after the cleanup
  helper gained the `outcomeIds`, `interactionIds`, `contactPointIds` and `contactIds` categories
- **CW-IR004** — exact timestamp serialization under a **non-UTC** timezone. The timestamp columns
  are `timestamp(3)` without time zone and are read through raw SQL, so a local-timezone parse
  would shift values while keeping the ISO format. Under `TZ=UTC` the suite passes either way.

### New non-blocking findings (not implemented)

- **CW-RR001** — the numerical limit values are not independently pinned by any test. Every limit
  assertion is derived from the imported production constants, and the fixtures scale with them, so
  an accidental change to an approved limit would not be detected. A small test addition that pins
  the five literal values is recommended **before** local QA; it requires implementation approval.
- **CW-RR002** — in the exact-limit test, the expected person-point total is expressed through the
  global-limit constant instead of `contacts × points-per-contact`; numerically correct today only
  by arithmetic coincidence. Fails in the safe direction. Cosmetic.
- **CW-RR003** — test files are excluded from the repository typecheck (`tsconfig.json` includes
  only `src/**/*.ts`) and Vitest transpiles without type checking, so no command type-checks the
  integration suite. Pre-existing condition.

None of these three findings has been implemented.

### Production prerequisites

- **Auth / Membership** (Stage 6) — tenant filtering is not user authorization
- **CW-IR005** — sanitize unexpected API errors (no `setErrorHandler` is registered) and evaluate
  transaction reliability, including timeout behavior
- **CW-IR007** — query performance and index evaluation

### Deferred technical debt

- **CW-IR008** — the defensive global person-point truncation branch is unreachable with the
  current limits, because 10 contacts × 5 points can never exceed 50
- **CW-IR009** — `Required<KnownTestFixtureIds>` diverges from the usage in other test files
- **CW-IR010** — eligibility predicates are duplicated between the count query and the select query
- **CW-IR011** — unused selected columns and an unused local variable
- **CW-RR002** — limit test expectation expressiveness
- **CW-RR003** — test files excluded from the repository typecheck

### Acknowledged deferred payload risk

String lengths are unrestricted. Company names, knowledge content, contact point values and source
URLs are returned in full, with no maximum length and no server-side truncation. Collection counts
are bounded, but total payload size is not. This is accepted for v1 and remains deferred.

## Stage 5.1 proposed local backend QA sequence

**Not executed.** This is a proposal for the owner's Windows machine, to be run from the
repository root unless noted. Commands are PowerShell-compatible. Do not record any step as
passed without captured output.

Treat the previously established Windows development environment as **historical information
until reverified**: dependency state, database availability and environment files must all be
re-checked rather than assumed.

Preconditions before any database step:

- Never use the development or production database for integration testing.
- `TEST_DATABASE_URL` is mandatory and must point at an isolated authorized database.
- The guards refuse `NODE_ENV` other than `test`, refuse a missing `TEST_DATABASE_URL`, refuse the
  development database name `ai_lead_hunter`, require a name equal to `ai_lead_hunter_test` or
  ending in `_test`, and verify `current_database()` before every cleanup.
- Verify the target **without printing secrets**: check the variable name and the database name
  only, never the full connection string.
- `npm test` is defined as `npm run test:db:prepare && vitest run`, so it prepares the test
  database **implicitly**. Do not run `npm test` before test-database preparation is approved.
- `npm run test:db:prepare` runs `prisma migrate deploy` against the test database. It does not
  create the database, so the empty database must exist first.

| # | Step | Command / action |
|---|------|------------------|
| 1 | Verify branch, candidate and clean tree | `git fetch origin feat/company-workspace-readonly-v1`; `git switch feat/company-workspace-readonly-v1`; `git rev-parse HEAD` must equal `d23bd17a47139d7c4ffa083de956a9f580ff3439`; `git status --porcelain` must be empty |
| 2 | Obtain approval for the small CW-RR001 test addition | Owner decision; if approved, implement, then re-run steps 10–12 only |
| 3 | Install locked dependencies, if required and authorized | `cd backend`; `npm ci` |
| 4 | Generate Prisma Client | `npm run prisma:generate` |
| 5 | Validate the Prisma schema | `npm run prisma:validate` |
| 6 | Verify test database safety and target, without exposing secrets | Confirm a `backend/.env` exists and defines `TEST_DATABASE_URL`; confirm the target database name ends in `_test`; optionally `npm run prisma:status` |
| 7 | Prepare the isolated test database — **only after explicit approval** | Create the empty database once, then `npm run test:db:prepare` |
| 8 | Backend typecheck | `npm run typecheck` (note: this does not cover `backend/tests/`) |
| 9 | Backend build | `npm run build` |
| 10 | Targeted Company Workspace integration suite | `npx vitest run tests/integration/getCompanyWorkspace.integration.test.ts` |
| 11 | Full backend regression suite | `npm test` |
| 12 | Targeted non-UTC timezone run | `$env:TZ = "Asia/Yekaterinburg"; npx vitest run tests/integration/getCompanyWorkspace.integration.test.ts; Remove-Item Env:\TZ` |
| 13 | Review evidence and resolve any actual defects | Record output per step; fix only real defects, within an approved scope |
| 14 | Obtain explicit owner backend acceptance | Owner decision; the agent must not self-accept |

Notes:

- Step 10 covers the slice under review; step 11 covers cross-suite regression including CW-R004.
  They are intentionally different scopes, not a duplicated full-suite run.
- Step 12 is the only step that can close the non-UTC part of CW-IR004.
- Step 11 is the only step that executes the full suite. Do not add further full-suite runs.
- `npm run db:check` targets the development database and is **not** part of this QA sequence.

## Frontend boundary

- Frontend implementation: **NOT STARTED and NOT AUTHORIZED**
- Conceptual UI/UX design may proceed independently of runtime QA
- Future approved route: `/companies/:companyId`
- Navigation entry points: Today company links and Recheck company links
- Allowlisted return state: `today` or `recheck`
- Invalid or missing return state: fall back to `/`
- Existing action handlers and pending states must be preserved
- **No new write controls in v1**
- Frontend implementation requires separate owner approval, and only after backend acceptance

## Risks and blockers

- Dual data path: LocalStorage leads UI vs backend Company model/API
- Backend API has tenant `businessId` in paths but no Auth/Membership yet (Stage 6);
  tenant filtering is not user authorization and this is a production blocker
- Stage 5.1 has **no runtime verification at all**: the integration suite has never been executed,
  so CW-R003 / CW-IR003, CW-R004 and the non-UTC part of CW-IR004 are open
- `backend/tests/` is outside the typecheck scope, so the integration suite's types are only
  validated by actually running it (CW-RR003)
- Approved numerical limits are not pinned by any test (CW-RR001)
- Unrestricted string lengths leave total payload size unbounded
- CI currently emphasizes frontend deploy; the backend test gate is not equivalent
- The continuity branch is pushed but is not on `main`; it must not be PR'd or merged without
  separate owner approval
- Stale open PR #1 (Cloud Agent notes) is docs drift; not part of the Stage 5 queue
- The Windows development environment state is historical until reverified

## Forbidden on the current stage

Do not do these until the owner explicitly changes roadmap/handoff:

- Mark Stage 5, or the 5.1 backend slice, as completed or accepted
- Claim any test, build or runtime check passed without captured evidence
- Implement the Company Workspace frontend, or any new write control
- Implement CW-RR001, CW-RR002 or CW-RR003 without implementation approval
- Use the development or production database for integration testing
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

- **All backend runtime behavior.** No test, build, typecheck, migration, seed or server start
  was executed; no database was accessed; no dependency was installed.
- Remote tip freshness beyond the `git ls-remote` check performed for this snapshot
- Prisma 7 `RepeatableRead` behavior on `@prisma/adapter-pg` (CW-R003 / CW-IR003)
- Shared test cleanup regression across other backend suites (CW-R004)
- Timestamp serialization under a non-UTC timezone (CW-IR004)
- Local Windows environment readiness: dependency install state, Postgres availability,
  existence and contents of `backend/.env`
- Query performance and index suitability (CW-IR007)
- External trackers (for example Linear), if any

## Required approvals

1. Owner review of continuity file contents: confirmed 2026-11-29
2. One local continuity commit: authorized 2026-11-29; the continuity branch has since been pushed
3. Separate approval still required for a continuity PR or merge
4. Separate approval required for staging, committing and pushing **this** continuity update
5. Owner approval required before preparing the isolated test database
6. Owner approval required for the small CW-RR001 test addition
7. Explicit owner backend acceptance required after QA evidence; the agent must not self-accept
8. Owner approval required for the Company Workspace frontend implementation, after backend acceptance
9. Owner approval required for the future write slice wiring assessment / start-work
10. Separate approval required for any `AGENTS.md` / `README.md` edits

## Recommended agent mode

- Immediate next product step: **Agent mode** limited to the Stage 5.1 local backend QA sequence,
  pausing for approval at the test-database step
- Morning Resume: **Ask mode**, read-only; propose the next step and wait
- Continuity documentation updates: **Agent mode** limited to `.continuity/`, with staging, commit
  and push gated on explicit owner authorization
- Company Workspace frontend: **Ask mode** for conceptual design; implementation only in
  **Agent mode** after backend acceptance and a separate scope approval
