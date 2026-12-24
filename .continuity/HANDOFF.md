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

All SHA values in this section are **confirmed as of this snapshot** (`2026-12-24`), verified
locally and against `origin` with `git ls-remote` before this file was written. Re-verify them
before treating them as current.

- Last verified at: `2026-12-24` (Stage 5.1 runtime QA, CW-RR001 commit and owner acceptance; git re-checked before write)
- Previous verification: `2026-12-02` (Stage 5.1 backend independent re-review)
- Project: `AI Lead Hunter`
- Repository: `NataliaLapkina/AI-Lead-Hunter`
- Canonical main SHA (full): `04835edd3af10e1093ef35f0c8a6ff4cf0c70594`
- Canonical main SHA (short): `04835ed` — `fix(security): restrict backend to local loopback`
- Verified base SHA (full): `04835edd3af10e1093ef35f0c8a6ff4cf0c70594` (unchanged; `main` is `0 / 0` vs `origin/main`)
- Continuity branch: `cursor/continuity-storage-v1-1318`
- Continuity branch HEAD (full) at this snapshot: `482b402948298f7292de566fea83456c5496e6c5` — `docs(continuity): record company workspace backend checkpoint`
- Continuity branch push state: **pushed**; `origin/cursor/continuity-storage-v1-1318` equals the local tip (`0 / 0`); two commits ahead of `main`; no PR, no merge
- Company Workspace feature branch: `feat/company-workspace-readonly-v1`
- Feature branch HEAD at verification (full): `b4c9680c677d4935bb57f6edc1754f620675e28d` — `test(companies): pin approved workspace payload limits`
- Feature branch push state: **pushed** by fast-forward (`d23bd17..b4c9680`); `origin/feat/company-workspace-readonly-v1` equals the local tip (`0 / 0`); three commits ahead of `main`; no PR, no merge
- Initial backend candidate (full): `258ab7e770557005fdbefce5ef92602ef6bb680a` — `feat(companies): add read-only company workspace backend`
- Reviewed backend candidate (full): `d23bd17a47139d7c4ffa083de956a9f580ff3439` — `test(companies): strengthen company workspace integration coverage`
- Accepted backend state (full): `b4c9680c677d4935bb57f6edc1754f620675e28d` — the reviewed candidate plus the CW-RR001 test
- Candidate relationship: `258ab7e7` → `d23bd17a` → `b4c9680c`, each a direct single-parent descendant; no history rewrite, no force push
- Product-code state at verification: Company Workspace read-only backend on the feature branch only; `main` unchanged; no schema changes and no migrations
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
- Slice **5.1 backend**: IMPLEMENTED — INDEPENDENT STATIC REVIEW PASSED WITH NOTES — RUNTIME QA **PASS** — **ACCEPTED BY THE OWNER ON 2026-12-24**
- The acceptance covers the current development stage only. It is **not** a production
  authorization; the production prerequisites below remain open.
- Stage 5 is **not completed** and stays `Current`.
- Slice **5.2 frontend**: not started and not authorized. The next step is preparing the 5.2
  implementation, only after the accepted backend is integrated into the main branch and the
  owner gives a separate authorization.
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

Stage 5 (2026-12-24):

- Owner authorization of a controlled Cloud Environment preparation: dependency install,
  a PostgreSQL instance inside the Cloud VM only, and an isolated local test database
- Owner approval of the CW-RR001 test addition as a separate new file
- Owner authorization of the full backend runtime QA on the isolated local test database,
  including applying the seven existing migrations there
- Owner authorization of one targeted commit and a fast-forward push of the CW-RR001 test only
- **Owner acceptance of Stage 5.1 Company Workspace Backend on 2026-12-24**, based on the
  independent review and the completed runtime QA; explicitly limited to the current
  development stage and **not** a production authorization
- Owner decision: a separate security audit of the npm findings is mandatory before production
- Owner approval of the Company Workspace visual concept: the next action is the main semantic
  accent, knowledge is the central area, a short description, contacts, internal working tabs,
  and no duplication of account and settings surfaces
- Owner decision: that visual concept describes the full version and does **not** extend the
  previously agreed read-only scope of slice 5.2
- Owner decision: Stage 5 stays `Current`; the next step is preparing the slice 5.2
  implementation after the accepted backend is integrated into the main branch and a separate
  owner authorization is given

### Completed Stage 5 activities

Items 1–16 are the design, implementation and static review activities. None of them, on its
own, constitutes runtime verification; items 17–22 record the runtime work.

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
17. READ-ONLY audit of repository state, Cloud Environment readiness and CW-RR001 (2026-12-24)
18. Controlled Cloud Environment preparation: `npm ci`, PostgreSQL 16.16 inside the Cloud VM,
    isolated local test database, Prisma Client generation (2026-12-24)
19. CW-RR001 implementation as a separate new test file (2026-12-24)
20. Full backend runtime QA on the isolated local test database: **PASS** (2026-12-24)
21. Controlled commit and fast-forward push of the CW-RR001 test only — `b4c9680c` (2026-12-24)
22. **Owner acceptance of the Stage 5.1 backend slice** (2026-12-24)

**Runtime QA has been performed and passed.** The evidence is recorded below under
“Stage 5.1 runtime QA evidence”. Everything ran against an isolated local test database inside
the Cloud VM; the development and production databases were never used. Do not record any
further test as passed without captured evidence.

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
- 2026-12-24: `main` still at `04835edd…`; continuity branch still at `482b4029…`, pushed
- 2026-12-24: the feature branch gained exactly one commit, `b4c9680c` — `test(companies): pin
  approved workspace payload limits`, a direct single-parent descendant of `d23bd17a`, pushed by
  fast-forward (`d23bd17..b4c9680`), with no amend, reset, rebase or force push
- 2026-12-24: `b4c9680c` adds exactly one new file,
  `backend/tests/companyWorkspaceLimits.test.ts` (+22, `create mode 100644`); production source,
  existing tests, the Prisma schema, migrations, `package.json`, `package-lock.json`, the
  frontend, CI, `AGENTS.md` and `README.md` are unchanged
- 2026-12-24: the QA environment is a Linux Cloud VM, not the owner's Windows machine —
  Node.js v22.24.0, npm 10.9.9, PostgreSQL 16.16 installed inside that VM and bound to loopback

### Agent conclusions

- The dual LocalStorage-leads vs backend-Company path remains a Stage 5 concern; slice 5.1
  deliberately did not change the leads path
- Static review confirmed contract shape and assertion correctness; the runtime items it could
  not cover have now been closed by the executed QA recorded below
- Runtime QA was executed on Linux with PostgreSQL 16.16, so the owner's Windows environment
  remains unverified; this is an environment-coverage gap, not a known defect
- Continuity storage should remain two files unless the owner expands the design

## Next queue (max 3)

The continuity-storage introduction is complete and is **not** in the active queue.
Stage 5.1 QA and the owner acceptance decision are complete and have left the queue.

### 1) Integration of the accepted backend into the main branch

- Stage: 5. Company Workspace, slice 5.1 follow-up
- First step: decide the integration route for `feat/company-workspace-readonly-v1` at
  `b4c9680c` — pull request or another owner-chosen route — and verify a clean fast-forward
  relationship to `main` at `04835edd…`
- Done when: the accepted backend is on `main`, or the owner records a different decision
- Owner approval needed: yes, for a PR and for any merge; the agent must not open or merge one
  on its own

### 2) Stage 5.2 — preparing the frontend implementation

- Stage: 5. Company Workspace, slice 5.2
- First step: conceptual UI/UX design of the `/companies/:companyId` screen against the recorded
  backend contract and the owner-approved visual concept; no implementation, no new write controls
- Done when: a reviewed design proposal exists with no frontend code changes
- Owner approval needed: not for conceptual design; implementation requires both the integration
  of the accepted backend into the main branch and a separate owner authorization

### 3) Separate security audit of the npm findings

- Stage: cross-cutting production prerequisite
- First step: assess the recorded npm advisories against actual product usage, separating runtime
  exposure from development-only tooling
- Done when: each finding has a recorded applicability verdict and a remediation decision
- Owner approval needed: yes, for any dependency change; this audit is **mandatory before
  production** and is not part of the Stage 5.1 acceptance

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

Recorded from the candidate source. These are design properties confirmed by static review and
subsequently exercised by the executed runtime QA.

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
- **CW-IR004** — exact UTC instants, null timestamps and millisecond precision asserted. The
  non-UTC part was closed later by the executed QA.

Exact-limit and overflow boundary coverage exists for all five approved limits. No previously
meaningful assertion was weakened; all ten original test cases are retained and two were added.

### Closed by runtime QA on 2026-12-24

- **CW-R003 / CW-IR003** — **CLOSED.** Prisma 7.9.1 runs the `RepeatableRead` interactive
  transaction through `@prisma/adapter-pg` against PostgreSQL 16.16 without error.
  `runCompanyWorkspaceReadTransaction` in
  `backend/src/infrastructure/companies/companyRepository.ts` sets
  `Prisma.TransactionIsolationLevel.RepeatableRead` explicitly, and it is the only read path of
  the Workspace endpoint, so every passing Workspace test traversed it. An incompatibility would
  have thrown at transaction start and failed all of them.
- **CW-R004** — **CLOSED.** The full regression suite passed across all 18 files and 293 tests
  after the cleanup helper gained the `outcomeIds`, `interactionIds`, `contactPointIds` and
  `contactIds` categories. Direct database evidence after the run: `Business`, `Company`,
  `Contact`, `ContactPoint`, `Knowledge`, `Task`, `Recommendation`, `Decision`, `Interaction`,
  `Outcome`, `Membership` and `User` all held zero rows, while the seven migration records
  remained intact — fixture-scoped cleanup only, no global `TRUNCATE` and no reset.
- **CW-IR004** — **CLOSED, including the non-UTC part.** The targeted suite passed with the
  process timezone at `Asia/Yekaterinburg` (`offsetMinutes=-300`, local start time `23:49:48`
  against UTC `18:49:48`), so reading `timestamp(3)` columns through raw SQL does not shift
  values outside UTC.
- **CW-RR001** — **CLOSED.** `backend/tests/companyWorkspaceLimits.test.ts` pins the five
  approved limits as literals — 10 / 10 / 5 / 50 / 100 — independently of the production
  constants. It runs as part of the full suite and is saved in commit `b4c9680c`.

### Remaining non-blocking findings (not implemented)

- **CW-RR002** — in the exact-limit test, the expected person-point total is expressed through the
  global-limit constant instead of `contacts × points-per-contact`; numerically correct today only
  by arithmetic coincidence. Fails in the safe direction. Cosmetic.
- **CW-RR003** — test files are excluded from the repository typecheck (`tsconfig.json` includes
  only `src/**/*.ts`) and Vitest transpiles without type checking, so no command type-checks the
  integration suite. Running the suite exercises it at runtime but does not type-check it.
  Pre-existing condition.

Neither of these two findings has been implemented.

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

## Stage 5.1 runtime QA evidence

**Result: PASS.** Executed on 2026-12-24 in a Linux Cloud VM against an isolated local test
database. The QA ran on candidate `d23bd17a` with the new CW-RR001 test present in the working
tree; the identical tested file was afterwards preserved by commit `b4c9680c`, so the accepted
state matches what was tested byte for byte.

### Environment

- Linux Cloud VM, 4 vCPU, ~15 GB RAM; Node.js `v22.24.0`, npm `10.9.9`
- PostgreSQL `16.16` installed **inside the Cloud VM only**, listening on loopback
  `127.0.0.1:5432` and `::1:5432`, with `scram-sha-256` for loopback connections
- Dedicated non-superuser role `ai_lead_hunter_test_user` owning the database
  `ai_lead_hunter_test`; no other application database exists on the cluster and the development
  database `ai_lead_hunter` is absent
- `DATABASE_URL` and `TEST_DATABASE_URL` both target `127.0.0.1:5432/ai_lead_hunter_test` as that
  role, and are identical, which the existing smoke test requires. Values are kept in
  `backend/.env` with mode `0600`, excluded from git by `.gitignore`, and were never printed
- `backend/node_modules` installed with `npm ci` from the committed lockfile; `package.json` and
  `package-lock.json` unchanged

### Executed commands and results

| Step | Command | Exit code | Result |
|------|---------|-----------|--------|
| Dependencies | `npm ci` | 0 | 238 packages |
| Prisma Client | `npm run prisma:generate` | 0 | Prisma Client `v7.9.1` generated |
| Test database | `npm run test:db:prepare` | 0 | the seven existing migrations applied; `TEST_DATABASE_READY:ai_lead_hunter_test` |
| Migration status | `npx prisma migrate status` | 0 | `Database schema is up to date!`; 7 rows in `_prisma_migrations`, 24 tables |
| Schema | `npm run prisma:validate` | 0 | schema valid |
| Types | `npm run typecheck` | 0 | no errors |
| Build | `npm run build` | 0 | `dist/` produced |
| Targeted suite, UTC | `TZ=UTC npx vitest run tests/integration/getCompanyWorkspace.integration.test.ts` | 0 | 1 file, **12 passed, 0 failed** |
| Full regression, UTC | `TZ=UTC npm test` | 0 | 18 files, **293 passed, 0 failed** |
| Targeted suite, non-UTC | `TZ=Asia/Yekaterinburg npx vitest run tests/integration/getCompanyWorkspace.integration.test.ts` | 0 | 1 file, **12 passed, 0 failed** |

Headline numbers: the full regression is **293 tests across 18 files with 0 failures**. Counting
the two additional targeted runs, **317 test executions** completed with no failure.

Process timezone was confirmed for both targeted runs rather than assumed: `resolved=UTC` with
`offsetMinutes=0` for the UTC run, and `resolved=Asia/Yekaterinburg` with `offsetMinutes=-300`
for the non-UTC run.

Database safety during QA: migrations were applied only to `ai_lead_hunter_test`; no reset, no
global `TRUNCATE`, and no external or development database was contacted.

### Recorded npm advisory warnings

`npm audit` reported **13 vulnerabilities — 2 critical, 8 high, 3 moderate** (no info, no low) in
the backend dependency tree. Nothing was updated and `npm audit fix` was not run.

- critical: `vite` (via `vitest`), `cross-spawn`
- high: `fastify` (direct), `prisma` (direct), `mysql2` (via `prisma`), `fast-uri`,
  `deepmerge-ts`, `effect`, `source-map-js`
- moderate: `vitest` / `@vitest/mocker` (direct), `semver`

A **separate security audit is mandatory before production.** The applicability of these findings
to this product is **not** established: several affected packages are development or test tooling
rather than server runtime, and some arrive transitively through the Prisma CLI. Treat the list as
input for that audit, not as a verdict in either direction. One connection is worth carrying
forward: part of the `fastify` advisories concerns error and not-found handling, which overlaps
with the open CW-IR005 prerequisite.

## Stage 5.1 executed backend QA sequence (Linux Cloud VM, actual)

This is the sequence that was actually executed on 2026-12-24, from `backend/` unless noted.
It is the authoritative record of how Stage 5.1 was verified.

1. Verify branch, candidate SHA and a clean working tree.
2. Verify that `DATABASE_URL` and `TEST_DATABASE_URL` target only the local test database, without
   printing secrets.
3. `npm ci`.
4. `npm run prisma:generate`.
5. `npm run test:db:prepare` — applies the seven existing migrations to the test database only.
6. Verify the applied migrations, the table list and the absence of leftover rows.
7. `npm run prisma:validate`, `npm run typecheck`, `npm run build`.
8. `TZ=UTC npx vitest run tests/integration/getCompanyWorkspace.integration.test.ts`.
9. `TZ=UTC npm test`.
10. `TZ=Asia/Yekaterinburg npx vitest run tests/integration/getCompanyWorkspace.integration.test.ts`.
11. Confirm the process timezone for both targeted runs.
12. Re-verify fixture cleanup directly in the database.

`npm run db:check` targets the development database and was **not** part of this sequence.

## Stage 5.1 proposed local backend QA sequence (Windows, reference only)

**Reference material, superseded by the executed Linux sequence above.** It is retained because
the owner's Windows machine remains unverified and this is the adapted form for it. Commands are
PowerShell-compatible. Do not record any step as passed without captured output.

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
- Reference drift to keep in mind if this sequence is ever replayed on Windows: the branch tip is
  now `b4c9680c`, not the `d23bd17a` named in step 1; step 2 is already done, since CW-RR001 is
  implemented and committed; and CW-R003 / CW-IR003, CW-R004 and CW-IR004 are already closed, so
  a Windows replay would only add environment coverage, not new findings.

## Frontend boundary

- Frontend implementation: **NOT STARTED and NOT AUTHORIZED**
- Conceptual UI/UX design may proceed
- Future approved route: `/companies/:companyId`
- Navigation entry points: Today company links and Recheck company links
- Allowlisted return state: `today` or `recheck`
- Invalid or missing return state: fall back to `/`
- Existing action handlers and pending states must be preserved
- **No new write controls in v1**
- Backend acceptance is done (2026-12-24). Implementation additionally requires the accepted
  backend to be integrated into the main branch **and** a separate owner authorization

### Owner-approved visual concept (2026-12-24)

- The next action is the main semantic accent of the screen
- Knowledge is the central area
- A short company description is present
- Contacts are present
- Internal working tabs organize the screen
- No duplication of account and settings surfaces

This concept describes the full version of the screen. It does **not** extend the previously
agreed read-only scope of slice 5.2: v1 stays read-only, with no new write controls, and it adds
no new backend capability.

## Risks and blockers

- Dual data path: LocalStorage leads UI vs backend Company model/API
- Backend API has tenant `businessId` in paths but no Auth/Membership yet (Stage 6);
  tenant filtering is not user authorization and this is a production blocker
- Unexpected API errors are not sanitized; no `setErrorHandler` is registered (CW-IR005)
- Query performance and index suitability were never measured; the QA ran on small fixtures in an
  otherwise empty database (CW-IR007)
- `backend/tests/` is outside the typecheck scope, so the integration suite's types are only
  validated by actually running it (CW-RR003)
- Unrestricted string lengths leave total payload size unbounded
- 13 npm advisories (2 critical, 8 high, 3 moderate) are recorded but not assessed for
  applicability; a separate security audit is mandatory before production
- The accepted backend is on the feature branch only; `main` does not yet contain it
- CI currently emphasizes frontend deploy; the backend test gate is not equivalent
- The continuity branch is pushed but is not on `main`; it must not be PR'd or merged without
  separate owner approval
- Stale open PR #1 (Cloud Agent notes) is docs drift; not part of the Stage 5 queue
- Runtime QA covered Linux with PostgreSQL 16.16 only; the Windows development environment
  remains historical until reverified

## Forbidden on the current stage

Do not do these until the owner explicitly changes roadmap/handoff:

- Mark Stage 5 as completed; the 5.1 slice is accepted, Stage 5 is not
- Treat the 5.1 acceptance as a production authorization
- Claim any test, build or runtime check passed without captured evidence
- Implement the Company Workspace frontend, or any new write control
- Implement CW-RR002 or CW-RR003 without implementation approval
- Change dependencies or run `npm audit fix` without separate owner approval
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

Backend runtime behavior has been verified; see “Stage 5.1 runtime QA evidence”. The following
remain unverified:

- Remote tip freshness beyond the `git ls-remote` check performed for this snapshot
- Behavior on the owner's local Windows environment: dependency install state, Postgres
  availability, existence and contents of `backend/.env`
- Query performance and index suitability under realistic data volumes (CW-IR007)
- Sanitization of unexpected API errors and transaction timeout behavior (CW-IR005)
- Applicability of the recorded npm advisories to this product
- Type correctness of files under `backend/tests/`, which no command type-checks (CW-RR003)
- Server startup and any end-to-end behavior beyond Fastify `inject()`
- External trackers (for example Linear), if any

## Required approvals

1. Owner review of continuity file contents: confirmed 2026-11-29
2. One local continuity commit: authorized 2026-11-29; the continuity branch has since been pushed
3. Separate approval still required for a continuity PR or merge
4. Separate approval required for staging, committing and pushing **this** continuity update
5. Isolated test database preparation: authorized 2026-12-24 and completed
6. CW-RR001 test addition: authorized 2026-12-24, implemented, committed and pushed (`b4c9680c`)
7. Owner backend acceptance of slice 5.1: given 2026-12-24, limited to the current development
   stage and not a production authorization
8. Owner approval required to integrate the accepted backend into the main branch, including any
   PR and any merge
9. Owner approval required for the Company Workspace frontend implementation, after that
   integration
10. Owner approval required for the future write slice wiring assessment / start-work
11. Owner approval required for any dependency change arising from the mandatory security audit
12. Separate approval required for any `AGENTS.md` / `README.md` edits

## Recommended agent mode

- Immediate next product step: **Ask mode** to agree the integration route for the accepted
  backend into the main branch; no PR or merge without explicit owner authorization
- Morning Resume: **Ask mode**, read-only; propose the next step and wait
- Continuity documentation updates: **Agent mode** limited to `.continuity/`, with staging, commit
  and push gated on explicit owner authorization
- Company Workspace frontend: **Ask mode** for conceptual design; implementation only in
  **Agent mode** after the backend is integrated into the main branch and a separate scope
  approval is given
- Security audit of the npm findings: **Ask mode** for assessment; any dependency change requires
  separate owner authorization
