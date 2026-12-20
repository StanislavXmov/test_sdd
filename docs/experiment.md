# OpenSpec evaluation log

## 2026-12-16 | Environment and Explore

First environment observation at 19:30:17 MSK. OpenSpec root verified at 19:33:00 MSK. This interval includes setup and permission waits. Exclude it from product planning time.

The workspace was empty. Git was initialized locally. Host Node 22.13.1 was below the CLI minimum of 22.20.0. Local Windows x64 tooling avoids switching other projects. Sandbox restrictions required authorized retries for npm network access, Git metadata and project skills. The core profile provides seven skills. Verification is a required review step even without the optional verify skill.

No product or architecture approved. No changes or specs exist. Next decision is the target user's problem. Then define MVP boundaries and compare stacks. No implementation authorized.

## Measurement protocol

For each change, record phase start and stop times with timezone and separate known waiting time. Track planning, implementation and spec maintenance separately without double counting. Count resolved requirement clarifications, rework cycles after review, distinct spec mismatches and confirmed regressions. Link each finding to a scenario and verification evidence. Record handoff issues, approval dates and the affected change. Report token usage only from actual counters. Use unavailable for missing observations.

Compare MVP and subsequent changes by scope, effort, findings and maintenance cost. No product measurements or token totals available yet.

## 2026-12-16 | Explore handoff

The owner authorized documenting discovery. Read the [product](exploration/product.md), [architecture](exploration/architecture.md), [GRID inventory](exploration/design-system.md) and [decision queue](exploration/open-questions.md). Resume with browser/API origin and authentication. The owner selected Turborepo alongside pnpm Workspaces and supplied GRID instead of selecting a generic visual style.

| Observation | Evidence and limits |
|---|---|
| Discovery responses | 24 owner replies covering 17 product and delivery choices through responsive web, 3 GRID and component strategy replies, and 4 architecture choices from stack through API contracts. Excludes permission to write these notes. These replies are not a count of individual approved requirements. |
| Time | Documentation checkpoint through the initial link check took 1 min 58 s elapsed (20:18:29–20:20:27 MSK). Earlier active planning time and waiting intervals were not tracked separately. |
| Implementation and verification | No application change started. Rework, spec mismatches, regressions and spec maintenance costs cannot yet be assessed. Token totals unavailable. |
| Handoff | Initial setup notes predate product selection. Use this entry for current context. No agent transition measured. |

OpenSpec inventory at handoff contained no changes or durable specs. No implementation or archive approval was given. Record future clarification counts per resolved question, separately from discovery replies.

## 2026-12-16 | Explore checkpoint 2

The owner authorized updating the discovery documents, adding ADRs and committing locally. No push, merge, application implementation or OpenSpec change was requested. The inventory still contains no changes or durable specs.

- **Decisions.** Four [ADRs](decisions/README.md) group the selected architecture. See the [test plan](exploration/testing.md), [infrastructure](exploration/infrastructure.md) and [Git workflow](exploration/git-workflow.md).
- **Discovery evidence.** Counted 14 additional option selections from deployment origin through local production rehearsal, excluding documentation approval. One explicit revision replaced temporary passwords with single-use links before implementation. This is a planning revision, with no code rework to measure.
- **Timing.** The workspace check began at 20:42:59 MSK. The first file inventory after drafting the ADRs was at 20:45:04 MSK. This partial interval includes tool waits. Total planning time, token usage and separate specification maintenance effort remain unavailable.
- **Handoff.** Earlier notes still described temporary credentials and periodic refresh. The updated product and architecture notes now cover link activation and SSE with fallback polling. No application measurements or regression results exist.
- **Next.** Resume with [security and edge cases](exploration/open-questions.md), confirm MVP boundaries and plan change decomposition before Propose.

## 2026-12-16 | Explore checkpoint 3

Owner authorized documentation, local commit and push on `docs/explore-checkpoint-2`. See [current handoff](../PROJECT_STATUS.md). This entry supersedes the earlier next steps. No OpenSpec change or application work was authorized.

- Counted 10 security selections (44–52 including 49.1) and 14 boundary decisions (53.1–53.14). These 24 replies exclude publication approval. They do not measure verified scenario coverage.
- Recovery link validity changed from 24 hours to one hour. First activation remains 24 hours. Required equipment expanded from search filters to saved requirements and notifications. Business-record cleanup automation was deferred. These are pre-implementation refinements.
- The workspace check began at 21:12:51 MSK. The interim inventory at 21:14:47 MSK preceded final review and publication. Total active planning time and actual token counts are unavailable. No application rework, regression, specification maintenance or mismatch measurement is available.
- Handoff risk identified in the previous snapshot: the decision queue and summary still described resolved questions and the old link lifetime. The new status page directs the next session to the MVP audit. Record whether a fresh session reconstructs scope, pending decisions and approval boundaries without repeating resolved questions.

## 2026-12-16 | Explore checkpoint 4

The owner accepted the fresh-session handoff as successful and authorized documentation and a local commit only. Starting from `95aef94` on `docs/explore-checkpoint-2`, the session reconstructed scope, seven ADRs, decisions 53.1–53.14, pending work and authorization limits from the repository. No prior transcript was needed. No settled discovery question was repeated. The branch name still mentions checkpoint 2, so verify the commit before resuming.

The owner resolved five cross-policy questions [D1–D5](exploration/mvp-audit.md), approved milestones A–C and deferred recurring bookings and external calendars. The owner separately approved the [24-step roadmap](exploration/roadmap.md) and execution principles. [Seven acceptance questions](exploration/open-questions.md) remain for future proposals. No change creation, specification, implementation, archive or publication was authorized.

Node 22.24.0 and OpenSpec 2.4.1 matched the pinned setup. Doctor recognized the project. Both inventories were empty and strict validation had no items to check. This observation concerns repository-based context recovery during Explore. Durable spec maintenance, behavioral coverage, rework and regressions cannot yet be assessed. Full recovery time, separate waiting time and token totals are unavailable.

## 2026-12-17 | Propose 01

The owner requested Propose for [initialize-application-workspace](../openspec/changes/archive/2026-12-17-initialize-application-workspace/proposal.md) on top of checkpoint 4 (`64e8e03`). Specification approval and Apply remain pending. The initial inventories were empty. OpenSpec reported all four planning artifacts complete. Both strict change and inventory validation passed. Two delta specs contain six requirements and thirteen scenarios. All twelve tasks remain open. No application behavior has been tested.

Observed planning interval from the workspace check to strict validation was 18:28:03–18:30:16 MSK, including tool waits. Separate waiting time, active effort and token totals are unavailable. Review the proposed probe timeout, local transport and CI policy before implementation.

## 2026-12-17 | Change 01 approved

The Product Owner approved [initialize-application-workspace](../openspec/changes/archive/2026-12-17-initialize-application-workspace/proposal.md) as recorded in `dc22610`, including the design, application-workspace and service-health deltas (six requirements, thirteen scenarios) and twelve tasks. Scope covers workspace setup, local database migrations, the web shell, health endpoints, contracts and baseline verification in development and CI. The local branch `change/initialize-application-workspace` starts at that revision. Strict validation passed again. Apply has not started and no behavioral evidence exists yet.

## 2026-12-17 | Apply 01 and local verification

The owner explicitly requested Apply. The observed interval from workspace inspection to CLI confirmation of all twelve tasks was 18:39:11–18:55:16 MSK. It includes setup, permission waits, implementation and testing. Separate active durations, waiting totals and token usage are unavailable. No scope revisions were requested.

Docker startup and sandbox access required retries. The first database outage test used an unavailable Testcontainers method. Switching the test to Docker CLI resolved that failure. The [verification report](verification/initialize-application-workspace.md) maps thirteen scenarios to evidence, including the limits of local workflow checks. All ten automated tests passed on a clean source checkout. Hosted CI is pending. The owner authorized a separate local implementation commit on 2026-12-17. Publication and archive approval remain pending.

## 2026-12-17 | Hosted verification 01

The owner authorized the push, PR and CI check. After REST creation failed with HTTP 500, GitHub CLI created [draft PR #1](https://github.com/StanislavXmov/test_sdd/pull/1) against master. The [verify](https://github.com/StanislavXmov/test_sdd/actions/runs/50097018627/job/154458274173) job passed in 80 seconds for PR head 670c2a4. GitHub warned about the Node 20 runtime target of checkout and setup-node v4. Archive and merge await separate approval.

## 2026-12-17 | Archive 01

The owner authorized archiving Change 01 with spec synchronization. The [archive](../openspec/changes/archive/2026-12-17-initialize-application-workspace/proposal.md) retains all planning artifacts and metadata. Only relative links in the archived design needed adjustment. Both new durable specs passed strict validation. Purpose and requirement bodies matched the deltas across six requirements and thirteen scenarios. No active changes remain.

The local post-archive pnpm verify run passed lint, type checks, builds and all ten automated tests. The observed interval from the first archive check at 19:12:51 MSK through the test start at 19:14:03 MSK includes tool waits. Vitest reported 12.37 seconds. Active maintenance time is unavailable. The owner subsequently authorized a separate archive commit and push to PR #1. Merge approval remains pending.

## 2026-12-17 | Change 01 merged

The owner approved a squash merge. [PR #1](https://github.com/StanislavXmov/test_sdd/pull/1) left draft status and merged into master as 30de41c at 19:19:28 MSK. The [archive revision check](https://github.com/StanislavXmov/test_sdd/actions/runs/50098566766) passed in 84 seconds for c5b8fbc. The [master push check](https://github.com/StanislavXmov/test_sdd/actions/runs/50099321392) passed in 68 seconds. Both runs warned about the Node 20 target of checkout and setup-node v4. The merged tree matched the reviewed branch. No subsequent change is authorized.

## 2026-12-17 | React skill before step 02

The owner requested project-level React guidance. Installed [Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices) v1.0.0 (MIT) under `.agents/skills/vercel-react-best-practices`. This changes the assistance available from step 02 onward. Track any observed effects separately from OpenSpec. No impact has been measured yet.

## 2026-12-17 | Propose 02

The owner requested [establish-grid-foundations](../openspec/changes/archive/2026-12-17-establish-grid-foundations/proposal.md) on the planning branch containing React skill commit c1fc2dd. Read-only inspection of GRID confirmed 43 variables and the primary button and field bindings. The observed hover background uses ink despite a separate accent-hover alias. The proposal distinguishes web adaptations from observed variants. The React skill informed state derivation and import boundaries. No productivity impact can be inferred.

The workspace observation at 19:34:12 MSK through initial strict validation at 19:37:17 MSK includes tool waits. Separate active time and token totals are unavailable. Four planning artifacts are complete. One proposed capability contains five requirements and twelve scenarios. All eleven tasks are pending. Strict validation passed for the proposal and both durable specs. No implementation or visual approval has occurred.

## 2026-12-17 | Change 02 specification approved

The Product Owner approved the [GRID foundations specification](../openspec/changes/archive/2026-12-17-establish-grid-foundations/specs/grid-foundations/spec.md) after confirming the existing [design](../openspec/changes/archive/2026-12-17-establish-grid-foundations/design.md) uses local shadcn/ui components backed by Base UI and styled with GRID through Tailwind CSS. This clarification required no scope change. The five requirements and twelve scenarios cover isolated Storybook previews, shared styling, the primary MD button, labeled field and readable Russian samples. The local change branch starts at c1fc2dd. All eleven tasks remain open. Apply has not started. Visual references await separate review in task 4.2.

## 2026-12-17 | Apply 02

The owner requested Apply for the approved GRID foundations scope. First timed implementation observation at 19:48:31 MSK. Handoff observation at 21:08:57 MSK includes tool and approval waits. Separate waiting, active implementation, spec maintenance and token totals are unavailable. The React skill informed direct imports and derived control states. No measured attribution is available.

[Local verification](verification/establish-grid-foundations.md) maps all twelve scenarios and the Change 01 regressions. Display line height and focus targeting needed correction before review. A broken token fixture failed the gate as intended. The Windows suite passed before the final Linux-only change from element to full-page capture. The Linux browser matrix then passed with all 20 candidate widths checked. No baseline is accepted yet. Task 4.2 awaits owner review. No implementation commit, hosted run or archive.

## 2026-12-17 | GRID visual approval

The Product Owner approved the 20 Linux reference images presented for task 4.2. Resumed Apply at 21:12:50 MSK. Approval covers the 360 and 1440 px views with packaged fonts. No commit, publication or archive authorization.

Apply completed at the 21:16:14 MSK handoff observation including waits. OpenSpec reported all_done (11/11). The isolated mismatch failed as intended. All 20 approved PNGs matched on Linux. Windows frozen install and uncached verification passed again, including 80 catalog cases and 11 Vitest tests. All three OpenSpec items passed strict validation. Separate active time and token totals are unavailable. Hosted CI remains pending.

## 2026-12-17 | Change 02 implementation commit

The owner authorized one local implementation commit with the approved visual references. Publication, PR creation and archive remain pending.

## 2026-12-17 | Hosted verification 02

The owner authorized push, draft PR creation and CI inspection. [Draft PR #2](https://github.com/StanislavXmov/test_sdd/pull/2) targets master from change/establish-grid-foundations. The [verify job](https://github.com/StanislavXmov/test_sdd/actions/runs/50124858836/job/154556381342) passed for head 3aa8de1 from 21:20:53 to 21:22:52 MSK (119 seconds). Frozen installation, strict validation, Gitleaks, high-severity audit gate, Chromium setup and pnpm verify all passed. Archive and merge remain pending.

## 2026-12-17 | Archive 02

The Product Owner authorized archiving [Change 02](../openspec/changes/archive/2026-12-17-establish-grid-foundations/proposal.md) with spec synchronization. The [GRID spec](../openspec/specs/grid-foundations/spec.md) preserves the purpose, five requirements and twelve scenarios. All five archived files matched the implementation revision after accounting for relative links in the design. All 82 relative paths checked resolved. Three durable specs passed strict validation. No changes remain active.

Windows pnpm verify passed after archive with 80 catalog cases and 11 Vitest tests (21:26:36 MSK, 14.60 s for Vitest). The observed archive interval from 21:24:07 to 21:27:00 MSK includes tool waits. Separate active time and token totals are unavailable. Archive commit, push and merge await authorization.

## 2026-12-17 | Archive publication 02

The owner authorized a separate archive commit, push to draft PR #2 and another GitHub Actions check. Merge remains pending.

## 2026-12-17 | Hosted archive verification 02

Archive commit 1ba0a1a reached [draft PR #2](https://github.com/StanislavXmov/test_sdd/pull/2). The [verify job](https://github.com/StanislavXmov/test_sdd/actions/runs/50126450831/job/154561962324) passed all steps from 21:28:45 to 21:30:37 MSK (112 seconds). GitHub reported CLEAN for the same head. Merge remains pending.

## 2026-12-17 | Change 02 merged

The owner authorized taking [PR #2](https://github.com/StanislavXmov/test_sdd/pull/2) out of draft, squash merge and verification on master. GitHub merged the reviewed head 1ba0a1a as a69f1f6 at 21:32:26 MSK. The Git trees matched. The [master push job](https://github.com/StanislavXmov/test_sdd/actions/runs/50127236630/job/154564698830) passed all steps in 103 seconds, from 21:32:36 to 21:34:19 MSK. No subsequent change is authorized.

## 2026-12-18 | Change 03 Explore and Propose

The owner resolved nine planning choices (03.1–03.9) and authorized [establish-audit-trail](../openspec/changes/archive/2026-12-18-establish-audit-trail/proposal.md) proposal creation only. Preserved the Change 02 handoff edits on codex/propose-audit-trail from a69f1f6. The existing shared database setting led to a proposed credential split. Generated text masking and optional reason codes also await review.

Observed planning checkpoint 18:43:37 MSK through validation at 18:45:46 MSK includes an 11.8 s branch command with permission handling. Exact phase start, separate waiting and active time, and token counts are unavailable. All four artifacts are complete. Strict change and inventory validation passed (one change and three specs). Six requirements contain 17 scenarios. All 11 implementation tasks are pending. No behavioral evidence collected. Next step is Product Owner review. Specification approval and apply authorization remain pending.

## 2026-12-18 | Change 03 specification approval

The Product Owner approved the [audit trail specification](../openspec/changes/archive/2026-12-18-establish-audit-trail/specs/audit-trail/spec.md) as presented, covering six requirements and 17 scenarios. Scope includes decisions 03.1–03.9, separate runtime and migration credentials, masking of sensitive generated text and optional safe reason codes. Strict validation passed again. All 11 tasks remain pending. Await explicit authorization to apply. No implementation or behavioral verification has started.

## 2026-12-18 | Change 03 apply authorization

The Product Owner authorized implementation and one separate local commit of the approved planning artifacts and handoff records. The implementation branch change/establish-audit-trail starts from a69f1f6. All 11 tasks remain pending at this checkpoint. No push authorized.

## 2026-12-18 | Change 03 Apply and local verification

The owner resumed implementation after planning commit b273494. First observed apply checkpoint 18:50:40 MSK, interrupted before code edits. Resumed checkpoint 18:53:46 MSK through scenario mapping check at 19:03:22 MSK. These timestamps include command and permission waits. Separate active time, complete waiting time and tokens are unavailable.

All 11 tasks completed. An initial [independent attempt record](verification/establish-audit-trail.md) test caught a DENIED classification mismatch across module instances. The shared writer export corrected it. API checks passed on rerun. Windows pnpm verify passed 80 catalog cases and 27 Vitest tests (19:02:10 MSK, 26.16 s). Strict validation passed. All 17 scenario names matched the evidence table. See the [report](verification/establish-audit-trail.md) for limitations and skipped checks. No implementation commit, publication, archive or merge authorized. Next step is owner review.

## 2026-12-18 | Change 03 implementation commit authorization

The owner authorized one local implementation commit on change/establish-audit-trail after verification. Push, PR publication, archive and merge remain pending.

## 2026-12-18 | Change 03 architecture review

After implementation commit 42c4df4, the Product Owner selected feature-based NestJS modules, hybrid test placement, mixed imports, public entry points enforced by ESLint and separate common and infrastructure directories. The owner authorized an updated proposal and [ADR 0008](decisions/0008-backend-module-architecture.md). Both remain proposed. The original 11 tasks stay complete and seven new tasks await approval. The audit delta matches 42c4df4 exactly.

Observed planning checkpoint 19:15:04 MSK through validation at 19:16:27 MSK. Separate waiting time, active time and token totals are unavailable. Strict change and inventory checks passed. No source changes or new behavioral evidence. Next step is owner review of the revised scope before applying it.

## 2026-12-18 | Change 03 architecture approval

The Product Owner approved [ADR 0008](decisions/0008-backend-module-architecture.md) and the [updated Change 03 plan](../openspec/changes/archive/2026-12-18-establish-audit-trail/proposal.md). The five backend conventions now apply. Tasks 5.1–5.7 remain open pending explicit authorization to start the refactor. The 17 audit scenarios and verified implementation at 42c4df4 are unchanged.

## 2026-12-18 | Change 03 refactoring authorization

The owner authorized a local architecture documentation commit followed by implementation of tasks 5.1–5.7. The refactoring code commit and publication remain separate decisions.

## 2026-12-18 | Change 03 refactoring handoff

The owner authorized the documentation commit 9ce1584 and the refactor. The first observed checkpoint at 19:18:14 MSK includes preparation for the documentation commit. The evidence check ran at 19:26:54 MSK. Separate implementation time, waiting time and token totals are unavailable. The [verification report](verification/establish-audit-trail.md) records the initial lint false positive, its fix and the successful rerun.

All 18 tasks are complete locally. Windows pnpm verify passed 40 Vitest cases in 12 files (19:26:13 MSK, 22.99 s) and 80 GRID cases. All 17 original scenarios remain mapped. Strict validation passed. The refactoring code, tests and updated evidence remain uncommitted for review. No push, PR, archive or merge authorized.

## 2026-12-18 | Change 03 refactoring commit authorization

The Product Owner authorized one separate local commit of the verified backend refactor, tests and supporting documentation. All 18 tasks are complete. Publication, archive and merge remain pending.

## 2026-12-18 | Change 03 publication and hosted verification

The owner authorized push, draft PR publication and CI verification. [Draft PR #3](https://github.com/StanislavXmov/test_sdd/pull/3) targets master with four commits through 2135229. The [Linux verify job](https://github.com/StanislavXmov/test_sdd/actions/runs/50338673962/job/155285119194) passed every step from 19:30:23 to 19:31:48 MSK (85 seconds), including frozen install, strict validation, Gitleaks, high-severity dependency audit and pnpm verify. GitHub reported CLEAN at the same head. GitHub also warned that checkout@v4 and setup-node@v4 target deprecated Node 20 and were run under Node 24. Archive with sync and merge await separate approvals.

## 2026-12-18 | Change 03 local archive

The owner authorized local archive with synchronization. The [archive](../openspec/changes/archive/2026-12-18-establish-audit-trail/proposal.md) preserves all five files from 2135229 with only relative link adjustments. The [audit trail specification](../openspec/specs/audit-trail/spec.md) retains the purpose, six requirements and 17 scenarios. All four durable specs passed strict validation. No active changes remain.

Windows pnpm verify passed after archival with 80 GRID cases and 40 Vitest tests in 12 files (19:35:05 MSK, 21.12 s). The observed archive interval from 19:32:55 through 19:35:39 MSK includes tool waits. Separate active time and token totals are unavailable. Two stale Change 01 evidence links now reference verified revision 670c2a4. Archive commit, publication, another CI run and merge await separate authorization.

## 2026-12-18 | Change 03 archive publication authorization

The owner authorized a separate archive commit, push to draft PR #3 and another CI check. Merge remains pending.

## 2026-12-18 | Change 03 hosted archive verification

Archive commit b4f0767 reached [draft PR #3](https://github.com/StanislavXmov/test_sdd/pull/3). The [Linux verify job](https://github.com/StanislavXmov/test_sdd/actions/runs/50340000856/job/155289708689) passed all steps from 19:37:23 to 19:39:16 MSK (113 seconds), including strict OpenSpec validation, Gitleaks, the high-severity dependency audit and pnpm verify. GitHub reported CLEAN for the same head. The PR remains open in draft against master. Merge awaits approval.

## 2026-12-18 | Change 03 merged

The owner authorized taking [PR #3](https://github.com/StanislavXmov/test_sdd/pull/3) out of draft, squash merge and verification on master. GitHub merged the checked head b4f0767 as 677ef27 at 19:40:53 MSK. The Git trees matched. The [master push job](https://github.com/StanislavXmov/test_sdd/actions/runs/50340719654/job/155292243052) passed every step from 19:41:20 to 19:43:23 MSK (123 seconds), including strict OpenSpec validation, Gitleaks, the high-severity dependency audit and pnpm verify. Change 03 is complete. Step 04 awaits authorization.

## 2026-12-19 | Change 04 Explore

The owner authorized context recovery and Explore only for bootstrap-admin-account. At the 09:49:35 MSK checkpoint, local master, origin/master and GitHub master matched at 677ef27. The sandbox DNS lookup failed first and an authorized remote check succeeded. The initial tree was clean on change/establish-audit-trail at 70cad9a. Only the two handoff documents differed from master.

OpenSpec 2.4.1 reported no active changes. All four specs passed strict validation (17 requirements, 42 scenarios). No behavioral checks were run. Reviewed the CLI and activation boundaries, ADR 0008 and AuditWriter. First pending decision is how an operator requests reissue before activation. No decisions resolved yet. Exact phase start, separate waiting time and token totals are unavailable. Explore remains open.

### 04.1 | Separate CLI commands

The owner selected option A. `pnpm admin:create` refuses duplicate creation without replacing the activation link. `pnpm admin:reissue` explicitly replaces the link only before first activation. One clarification resolved in Explore. Proposal and implementation remain unauthorized.

### 04.2 | Interactive account creation

The owner selected option A. `pnpm admin:create` prompts for first name, last name and email, validates the input and asks for confirmation before creation. Account details are not passed as command-line arguments. Two clarifications resolved in Explore. Propose and Apply remain pending.

### 04.3 | Reissue target confirmation

The owner selected option A. The operator enters the administrator email in `pnpm admin:reissue`. For a matching pending bootstrap administrator, the CLI warns that reissue invalidates the previous link and requests explicit confirmation. Three clarifications resolved in Explore. Propose and Apply remain pending.

### 04.4 | Correct the bootstrap email before activation

The owner selected option A, extending the Explore scope with `pnpm admin:correct-email` for the first administrator only before initial activation. Prompt for the current and replacement email and request confirmation. Preserve the account UUID and history, invalidate the old link, issue a replacement subject to the issuance limit and audit the correction. Four clarifications resolved in Explore. Propose and Apply remain pending.

### 04.5 | Activation racing with correction or reissue

The owner selected option A. When activation races with email correction or link reissue, the first successful commit wins. Lock the account row in PostgreSQL and recheck eligibility within the transaction. Activation prevents subsequent bootstrap changes. Correction or reissue invalidates the original link. Commit the successful operation with its audit events and record the losing rule refusal independently as DENIED. Five clarifications resolved in Explore. Propose and Apply remain pending.

### 04.6 | Email correction during the issuance limit

The owner selected option B, clarifying 04.4. Correct the email and revoke the old link immediately in one audited transaction. Issue a replacement immediately if at least one minute has elapsed since the last issuance. Otherwise leave the account pending without a live link, display the remaining wait and direct the operator to run `pnpm admin:reissue` with the corrected email after that interval. No automatic retry. Six clarifications resolved in Explore. Propose and Apply remain pending.

### 04.7 | One-time terminal display

The owner selected option A. All three bootstrap commands require an interactive terminal and reject redirected output before any mutation. Warn the operator to use a trusted terminal without session recording. Display each issued link once after confirmed commit, exclude it from logs and audit, and use explicit reissue if lost. The example URL was illustrative. Seven clarifications resolved in Explore. Propose and Apply remain pending.

### 04.8 | Activation URL fragment

The owner selected option A. Use `/activate#token=<token>`. Extract the token into memory only and immediately clear the fragment with `history.replaceState`. Reloading then requires reopening the original link. Submit the token and password in the HTTPS activation POST body. Apply `Referrer-Policy: no-referrer` and `Cache-Control: no-store`. Exclude both secrets from logs and test audit redaction against the chosen format. Eight clarifications resolved in Explore. Propose and Apply remain pending.

### 04.9 | Preliminary activation check

The owner selected option A. Before showing the password form, submit the token to `POST /api/accounts/activation/validate`. The check returns no personal data, leaves the account unchanged and neither consumes the token nor extends its lifetime. Show one generic message for unknown, expired, used or revoked tokens. Recheck validity inside the final activation transaction. Nine clarifications resolved in Explore. Propose and Apply remain pending.

### 04.10 | Manual retry of preliminary validation

The owner selected option A. On a network error, timeout or temporary service outage during preliminary validation, retain the token in memory only and offer manual retry without reloading. Do not retry automatically. Clear the token on confirmed invalidity. This decision excludes a lost response during final activation. Ten clarifications resolved in Explore. Propose and Apply remain pending.

### 04.11 | Lost response during final activation

The owner selected option A. If the activation outcome is unknown, clear the password, retain the token in memory only and offer a manual check through the preliminary validation endpoint. Never resend the password automatically. A valid token restores an empty password form. A temporary outage allows another manual check. An invalid token clears the token and leaves the outcome uncertain because use, expiry and revocation are indistinguishable. Report success only after server confirmation. Eleven clarifications resolved in Explore. Propose and Apply remain pending.

### 04.12 | Confirmed activation screen

The owner selected option A. After server-confirmed activation, clear the token and password from application state and replace the form on `/activate` with a GRID confirmation that the password was set and the page can be closed. Show no personal data, start no session and do not restore success on reload without a token. The sign-in action belongs to Change 05. Twelve clarifications resolved in Explore. Propose and Apply remain pending.

### 04.13 | Accounts feature boundary

The owner selected option A. One `AccountsModule` owns first administrator provisioning and activation under ADR 0008. Separate services coordinate bootstrap and activation, a repository handles SQL and a controller handles HTTP. Use the public audit interface for transactional writes. The file layout remains illustrative. Authentication and sessions stay outside Change 04. Thirteen clarifications resolved in Explore. Propose and Apply remain pending.

### 04.14 | Dedicated CLI context

The owner selected option A. A single `cli.ts` entry point runs all three commands via `createApplicationContext` and a dedicated `CliModule` without an HTTP listener. Reuse accounts, audit and database module definitions, explicitly wire audit into accounts and close the context after execution. Keep terminal interaction in the CLI and business rules in accounts. Fourteen clarifications resolved in Explore. Propose and Apply remain pending.

### 04.15 | Concurrent first administrator creation

The owner selected option A. Use a protected `admin_bootstrap` table with a primary key constrained to 1, an account foreign key and a creation timestamp. Grant runtime read and insert access only. Check that no administrator exists and commit the account, bootstrap record, activation token and successful audit events in one AuditWriter transaction. A competing bootstrap insert cannot commit a second account. The record identifies the original administrator independently of later role changes. Fifteen clarifications resolved in Explore. Propose and Apply remain pending.

### 04.16 | Per-issuance token storage

The owner selected option A. Store one `account_tokens` row per issuance with a UUID, account reference, purpose, SHA-256 digest and issuance, expiry, use and revocation timestamps. Only ACTIVATION is in scope. A partial unique index on account ID allows at most one unused, unrevoked row. Close any outstanding row, including an expired one, before inserting its replacement in the same transaction. Check expiry independently of cleanup and retain issuance time for rate limiting after revocation. Sixteen clarifications resolved in Explore. Propose and Apply remain pending.

### 04.17 | Retention after token revocation

The owner selected option A. Token cleanup is due 24 hours after the earliest of use, revocation or expiry. Closing an already expired row during reissue does not restart the retention period. Audit retention remains independent. Seventeen clarifications resolved in Explore. Propose and Apply remain pending.

### 04.18 | API-only token cleanup

The owner selected option A. Use `@nestjs/schedule` for idempotent cleanup at API startup and every 15 minutes. Exclude both startup and recurring execution from the CLI context. Under normal operation, cleanup may lag the retention threshold by up to 15 minutes. A failure emits a safe technical diagnostic without blocking the API. Retry on the next scheduled run. Token validity remains independent of cleanup. Eighteen clarifications resolved in Explore. Propose and Apply remain pending.

### 04.19 | Related audit events

The owner selected option A. Record distinct business changes under one operation UUID. Creation includes issuance. Reissue and email correction include revocation and issuance only when performed. Activation includes token consumption. Commit all success events with the business changes. Record a refusal or technical failure independently against the primary action under the existing audit specification. Exclude email values, passwords, tokens, hashes and links. Event names remain provisional. Nineteen clarifications resolved in Explore. Propose and Apply remain pending.

### 04.20 | Preliminary validation audit scope

The owner selected option A. Successful preliminary checks emit no business audit event. Record refusals as DENIED and technical errors as FAILURE for ANONYMOUS under ACTIVATION_TOKEN_VALIDATION. Include the token row ID only when reliably known. Never include the token or digest. Twenty clarifications resolved in Explore.

Inspection of AuditWriter.run confirmed that it stages SUCCESS before invoking business work. The interface for independent attempt recording remains open, as do public activation request limits. Propose and Apply remain pending.

### 04.21 | Independent attempt recording

The owner selected option A. Add a public `AuditWriter.recordAttempt()` for DENIED and FAILURE only. The caller decides when to record the attempt. Preserve `run()` behavior and share independent persistence, policy checks, sensitive data exclusions, timeout, safe diagnostics and loss counting. Cover the extension and regressions in Change 04 without editing the Change 03 archive. Twenty-one clarifications resolved in Explore. Propose and Apply remain pending.

### 04.22 | Separate activation request limits

The owner selected option A. Per IP, allow 60 preliminary checks and 20 activation submissions per minute in separate counters. These initial limits have no load-test evidence yet. Check before expensive work. On excess, return HTTP 429 with Retry-After and show the wait in the UI. Leave account and token state unchanged. Keep raw IP addresses out of audit. Counter storage and audit handling of throttled requests remain open. Twenty-two clarifications resolved in Explore. Propose and Apply remain pending.

### 04.23 | PostgreSQL rate limit counters

The owner selected option A. Store counters in PostgreSQL by operation scope and HMAC-derived IP key. Update atomically, share state across API instances and preserve it across API restarts. Keep the mechanism in `infrastructure/rate-limit` and the activation limits in accounts. The table layout remains preliminary pending window semantics. No performance measurements are available. Twenty-three clarifications resolved in Explore. Propose and Apply remain pending.

### 04.24 | Exact sliding window

The owner selected option B. Use PostgreSQL time to atomically count admitted requests per HMAC-derived IP key and operation over the preceding 60 seconds. Keep at most 60 in-window timestamps for preliminary checks and 20 for activation submissions. A timestamp leaves the window at age 60 seconds. Rate-limited requests add no timestamp and do not extend the wait. Derive Retry-After from the oldest in-window timestamp. Twenty-four clarifications resolved in Explore. Propose and Apply remain pending.

### 04.25 | HTTP 429 audit reason

The owner selected option A. Record each throttled request through `recordAttempt()` under its original action with ANONYMOUS, DENIED and RATE_LIMIT_EXCEEDED. Skip token lookup and omit the object ID, IP address, IP HMAC, token and digest. Preserve HTTP 429 if audit persistence fails. Audit volume under load remains unmeasured. Twenty-five clarifications resolved in Explore. Propose and Apply remain pending.

### 04.26 | Email normalization

The owner selected option A. Trim surrounding whitespace and lowercase the entire email for creation, lookup and correction. Store only the normalized value and enforce uniqueness in PostgreSQL. Preserve dots, plus tags and other valid address elements without provider-specific transformations. Twenty-six clarifications resolved in Explore. Propose and Apply remain pending.

### 04.27 | Explicit account states

The owner selected option A. Use PostgreSQL CHECK constraints for PENDING_ACTIVATION and ACTIVE and enforce consistency with activated_at and password_hash. Both fields start null and are set together on activation. Preserve the first activation timestamp. Link expiry, revocation, reissue and email correction leave account status unchanged. Use version for concurrency control. Later changes introduce additional states through migrations. Twenty-seven clarifications resolved in Explore. Propose and Apply remain pending.

### 04.28 | Activation origin and local HTTPS

The owner selected option A. Configure Vite with a locally trusted mkcert certificate and retain the loopback HTTP proxy to NestJS. Require a trusted HTTPS APP_ORIGIN for link issuance and validate it before mutation. Reject credentials, non-root paths, queries and fragments. Accept no interactive origin override. Keep certificates and private keys out of Git, cover HTTPS in browser tests and document setup in README. Production proxy selection remains in Change 23. Twenty-eight clarifications resolved in Explore. Propose and Apply remain pending.

### 04.29 | Bootstrap operator authorization

The owner selected option A. Restrict CLI access through host or SSH permissions and protected configuration. Require interactive confirmation and use the same restricted runtime database role as the API, without migration credentials or an additional operator secret. Expose no HTTP bootstrap commands. Audit operations as CLI and deny all three commands after activation. Document operator access in README. This model provides neither database-role isolation from the API nor personal operator attribution in application audit.

## 2026-12-19 | Change 04 Explore handoff

At the 10:22:23 MSK checkpoint, the owner had resolved 29 Explore decisions. The exact start, active duration, total waiting time and token count are unavailable. No proposal, implementation or behavioral verification occurred. The two local handoff files remain uncommitted on change/establish-audit-trail. Preserve them and the earlier handoff in 70cad9a when moving to the merged base. Await explicit authorization for Propose, followed by joint review. No specification approval or Apply authorization has been granted.

## 2026-12-19 | Change 04 Propose handoff

The owner authorized Propose only. Observed checkpoints ran from 10:28:03 MSK to the inventory check at 10:32:43 MSK. Active time, separate wait time and token usage are unavailable. [Planning](../openspec/changes/bootstrap-admin-account/proposal.md) produced four complete artifact groups and 29 unchecked tasks. The design references all 29 Explore decisions. Delta counts by capability (requirements/scenarios) are admin-bootstrap 4/17, account-activation 7/27, audit-trail 3/11 and application-workspace 1/4. Total 15/59. Strict change validation passed and strict inventory validation passed 5/5. No behavioral checks or implementation evidence yet.

Design inspection found that the current audit writer stages success events before locking business rows. A proposed compatible planner derives conditional events under lock to handle expiry and cooldown boundaries. Review this together with pre-session CSRF and HTTP failure mappings. No decision on these design details is implied by Explore. The current planning files and handoff remain uncommitted on change/establish-audit-trail. Carry them from the verified master base after review, including the 70cad9a handoff. Await joint review and separate authorization for specification approval, planning commit and Apply.

## 2026-12-19 | Change 04 joint review started

The owner requested review starting with proposal.md. First observed review checkpoint at 10:36:55 MSK. The scope matches roadmap step 04 and Explore. Suggested clarification for review: state who delivers the link, its lifetime and the local reachability constraint. Strict change validation passed. No planning artifact edits, behavioral checks, approval or Apply authorization. Await owner feedback before reviewing design.md.

## 2026-12-19 | Proposal review revision

The owner selected option A. One revision of proposal.md clarified one-time trusted delivery, 24-hour validity, absence of default passwords and loopback reachability. No scope change. Strict change and inventory validation passed (5/5 items). The next review topic is how to determine conditional audit events under lock. No specification approval or Apply authorization.

## 2026-12-19 | Design review D1

The owner selected option A. Determine conditional related events after locking the account and token, preserving fixed-list callers and audit staging before business writes. Task 2.2 already covers this extension. D2 remains open because static HTML alone cannot issue a browser-specific CSRF value. No specification approval or Apply authorization.

## 2026-12-19 | Design review D2

The owner selected option A for pre-session CSRF. Updated proposal, design, account-activation delta and tasks for GET /api/security/csrf and both protected POST routes. One additional requirement, four additional scenarios and one additional task bring the inventory to 16 requirements, 63 scenarios and 30 pending tasks. Strict change and inventory validation passed (5/5 items). Review proof expiry and HTTP responses in D3. No implementation or specification approval.

## 2026-12-19 | Design review D3 and first delta review

The owner selected option A for HTTP statuses, shared machine-readable codes, client localization and 15-minute CSRF validity. Updated design, account-activation and tasks. Added one requirement and seven scenarios, bringing the totals to 17 requirements, 70 scenarios and 30 pending tasks. Strict change and inventory validation passed (5/5 items). No behavior tested. Review finding S1 concerns missing explicit coverage in admin-bootstrap for correction to the same normalized email. No S1 decision, specification approval or Apply authorization yet.

## 2026-12-19 | Specification review S1

The owner selected option A. Added Unchanged normalized email to admin-bootstrap and its verification to task 3.3. The delta inventory now has 17 requirements, 71 scenarios and 30 pending tasks. Strict change and inventory validation passed (5/5 items). S2 concerns response precedence when a well-formed submission includes both an invalid link and a policy-rejected password. No S2 decision or behavioral verification yet.

## 2026-12-19 | Specification review S2

The owner selected option A. Added Invalid link takes precedence over password policy, clarified the valid-link precondition for password feedback and updated task 4.3. The inventory now has 17 requirements, 72 scenarios and 30 pending tasks. Strict change and inventory validation passed (5/5 items). No behavior tested. S3 asks whether HTTP 403 audit refusals should distinguish Origin and CSRF failures by reason code.

## 2026-12-19 | Specification review S3

The owner selected option A. Added separate ORIGIN_REJECTED and CSRF_INVALID refusal scenarios and expanded task 5.3 to check pre-lookup audit identity, privacy and preservation of HTTP 403 on audit loss. Strict change and inventory validation passed (5/5 items). The inventory now has 17 requirements, 74 scenarios and 30 pending tasks. No behavior tested. Task 6.1 calls for an origin mismatch test but the local startup outcome is unspecified. S4 remains open.

## 2026-12-19 | Specification review S4 and task review

The owner selected option A. Added Development origin mismatch, aligned design and task 6.1 with fail-fast local startup and documented how isolated tests can select a matching origin before startup. The inventory now has 17 requirements, 75 scenarios and 30 pending tasks. Strict change and inventory validation passed (5/5 items). No behavior tested. Task review T1 concerns overlapping contract work in 1.3 and 5.2 and implicit POST wiring and HTTP contract verification in 5.3–5.4. No task revision selected yet.

## 2026-12-19 | Task review T1 and approval checkpoint

The owner selected option A. Task 1.3 owns Zod and OpenAPI definitions and isolated tests. Task 5.2 consumes the CSRF contract, 5.3 wires and tests both activation POST routes and 5.4 verifies actual HTTP responses against all three contracts after throttling is connected. No additional task or scope change.

At 10:52:43 MSK all four planning artifact groups were complete. Strict change validation passed, inventory validation passed 5/5 and local document reference paths resolved. Design references all 29 Explore decisions. Compared with the initial proposal, requirements increased from 15 to 17, scenarios from 59 to 75 and tasks from 29 to 30. All tasks remain unchecked. No code or behavior was verified. Active review time, total waiting time and token usage are unavailable. Await separate specification approval, planning commit authorization and Apply authorization.

## 2026-12-19 | Change 04 specification approval

The Product Owner explicitly approved the reviewed [bootstrap-admin-account proposal](../openspec/changes/bootstrap-admin-account/proposal.md), design, four specification deltas and tasks, including Explore decisions 04.1–04.29 and review resolutions D1–D3, S1–S4 and T1. The approval covers 17 requirements, 75 scenarios and 30 tasks. All tasks remain unchecked. Strict inventory validation passed 5/5. No implementation or behavioral verification occurred. The separate local planning commit and Apply each await explicit authorization.

## 2026-12-19 | Change 04 planning commit authorization

The owner authorized creation of change/bootstrap-admin-account and one local commit of the approved planning artifacts and handoff records. The branch starts at 677ef27, verified against GitHub master. Both handoff files matched their pre-switch Git blob hashes before this checkpoint update. All 30 tasks remain pending. No Apply or push authorization.

## 2026-12-19 | Change 04 Apply authorization

The owner authorized implementation on change/bootstrap-admin-account after planning commit fbbe6d5. First observed Apply checkpoint at 10:58:23 MSK. OpenSpec reported ready with 0/30 completed. Implementation commit and publication remain unauthorized.

## 2026-12-19 | Change 04 Apply checkpoint

Tasks 1.1–5.6 are checked off (23/30). Earlier targeted runs included 19 API tests before redemption, four subsequent redemption tests and 32 HTTP and unit tests after API changes. Counts overlap and are not a full verification total. Corrected CommonJS test imports, provider identity, CLI result narrowing and scheduler module resolution. A burst of 21 synthetic requests produced 21 audit writes in 127 ms in one run. The limited sample establishes no production capacity. With owner permission mkcert was installed and local trust configured. A Chromium HTTPS readiness smoke test passed before the new activation journey was added.

The owner reported lingering processes and requested manual verification. The last combined lint, typecheck and build output was incomplete. No subsequent checks were launched. Updated cleanup on startup and assertion failure, addressed three lint warnings and added browser journeys for confirmed activation and uncertain outcomes. These edits are unverified. No cause of the reported processes has been established. Await owner-run checks, then finish the remaining tasks and trace evidence. No implementation commit or publication authorized.

## Change 04 browser architecture review

The owner raised the combined activation component and direct HTTP calls during Apply. [ADR 0003](decisions/0003-browser.md) already selects TanStack Router, Query and Form with Zod. The web manifest currently includes none of the three TanStack packages. Proposed for review: separate application composition, routes, feature modules and shared GRID controls. Isolate HTTP transport and contract parsing from Query operations, local flow transitions and form state. Keep credentials out of query keys, mutation variables and cached responses. Prevent background replay. Capture the agreed boundaries in design and an ADR after review. No new architecture decision approved yet. Inventory only, 23/30 tasks complete, no verification run.

The owner selected A for F1 (feature-based architecture), F2 (TanStack Router file-based routing) and F3 (a typed Fetch wrapper with Zod response validation). F4 remains open for how TanStack Query handles sensitive activation operations. These selections do not approve a revised plan. No implementation or verification in this review.

The owner selected F4 option B. Use TanStack Query for ordinary server state. Keep CSRF proof, activation link validation and password submission outside Query through the typed HTTP client and feature API with local state. Never automatically replay credentials. F5 (forms and validation) is next.

The owner selected F5 option A. TanStack Form manages fields and errors. Use shared Zod schemas for structural checks. Block empty and duplicate submissions. Keep strength feedback advisory and preserve the exact password. The server checks link eligibility before password policy. F6 (local UI state) is next.

The owner selected F6 option A. Use React state for simple UI, useReducer for complex transitions, custom hooks for coordination and scoped Context for shared values. Keep passwords in the form and secrets out of reducer state and actions. F7 (imports and module boundaries) is next.

The owner selected F7 option A. Align @app, @features and @shared aliases across TypeScript, Vite, Vitest and Storybook. Preserve @rooms/contracts. Use relative imports inside features, explicit index.ts exports for external consumers and direct shared imports. Compose features in routes or app. Enforce layer direction and feature isolation with ESLint, including relative imports and re-exports. F8 (test organization) is next.

The owner selected F8 option A. Colocate unit and component tests, separate web integration tests and retain full browser journeys under apps/api/test/e2e. [ADR 0009](decisions/0009-frontend-module-architecture.md) is proposed for review. The OpenSpec revision awaits confirmation. The approved plan remains at 23/30. No code changes or verification during this review.

## Change 04 frontend architecture approval

On 2026-12-19 the Product Owner explicitly approved [ADR 0009](decisions/0009-frontend-module-architecture.md) and revisions to the [proposal](../openspec/changes/bootstrap-admin-account/proposal.md), [design](../openspec/changes/bootstrap-admin-account/design.md#frontend-module-architecture) and [tasks](../openspec/changes/bootstrap-admin-account/tasks.md). F1–F8 add seven tasks (6A.1–6A.7) before group 6. All four deltas, 17 requirements and 75 scenarios are unchanged. OpenSpec list and Apply instructions reported 23/37 complete, 14 remaining and ready. Resume at 6A.1 under the existing Apply authorization. No implementation changes, strict validation, build or tests in this revision. The owner retains verification. No commit or publication authorized.

## Change 04 routing handoff

The owner requested the next Apply step. Installed pinned TanStack dependencies and updated the lockfile. Added application providers, file routes, pre-router fragment cleanup, a browser ordering assertion and Storybook plugin isolation. The command `pnpm --filter @rooms/web exec tsr generate` produced / and lazy /activate. Form integration belongs to 6A.6 and readiness still awaits 6A.5.

Task 6A.1 stays open (23/37). The owner runs clean-checkout typechecking, independent Storybook startup and the HTTPS browser journeys. No build, test, lint, typecheck, server or strict validation was launched. No commit or publication.

## Change 04 web module handoff

The owner requested the next task. Completed the structural work in 6A.2. The routes consume public activation and health exports. GRID controls and their test moved to shared/ui. Updated catalog imports, the evidence link and TypeScript paths. Vite and Vitest share web aliases and Storybook inherits Vite resolution. Workspace contracts and approved PNGs are unchanged. Direct HTTP calls moved with their pages pending 6A.4–6A.6.

OpenSpec Apply reports 24/37 complete. Runtime alias resolution and GRID regressions await owner-run checks. No application checks, strict validation, commit or publication. 6A.1 remains open and 6A.3 is next.

## Change 04 browser failure follow-up

The owner supplied Vitest 4.1.12 output for apps/api/test/e2e/browser.test.mjs. Confirmed activation and reload passed. The lost-response journey timed out waiting for the second manual check. Playwright route.fetch failed with UNABLE_TO_VERIFY_LEAF_SIGNATURE and exposed synthetic CSRF headers in diagnostics. Do not publish the raw log.

Kept Chromium TLS verification and the first pre-server abort. The second request now uses browser Fetch, with the test hiding a confirmed 204 from the application. Added explicit phase assertions and counted browser requests. Added the .ts suffix to the Vite alias import and enabled TypeScript extension imports for the no-emit client. Await owner rerun. No new passing evidence or task completion.

## Change 04 browser rerun

The owner reported that `pnpm.cmd typecheck` and `pnpm.cmd exec vitest run apps/api/test/e2e/browser.test.mjs` passed after the correction on the working tree based on fbbe6d5. Both browser journeys cover confirmed activation, reload and recovery from lost responses before and after commit. No rerun log or timing was supplied. Clean-checkout typechecking and independent Storybook startup remain unconfirmed for 6A.1. Task 6.3 still needs evidence for throttling, Russian error mappings, distinct 403 outcomes and ambiguous 5xx responses. Progress remains 24/37. Next implementation task is 6A.3.

## Change 04 routing verification

The owner confirmed all 6A.1 checks passed, including clean-checkout typechecking, fragment removal before router initialization and independent Storybook startup. Marked 6A.1 complete on owner evidence. OpenSpec Apply reports 25/37 complete and 12 remaining. Next task is 6A.3.

## Change 04 frontend boundary enforcement

Implemented [web/boundaries](../scripts/web-boundaries.mjs) in the workspace ESLint configuration for web source and tests. Added [12 allowed and 20 rejected cases](../scripts/web-boundaries.test.mjs) using ESLint.lintText with the project configuration. Static paths include aliases, relative traversal, re-exports, import types and literal dynamic imports. Computed module paths remain outside static resolution. No backend rule changes. Owner-run lint and Vitest evidence is pending, so 6A.3 remains open (25/37). No commit or publication.

The owner reported two unsafe-regex warnings and 31/32 passing web cases. Windows lowercased the imported routeTree.gen path while the matcher retained mixed case. Replaced both patterns with explicit name and extension matching, normalizing both sides and preserving the .gen suffix. Added three regression cases. Await owner rerun of lint and the 35 web cases.

The owner confirmed that `pnpm.cmd lint` and `pnpm.cmd exec vitest run scripts/web-boundaries.test.mjs` passed after the correction (35/35 web boundary cases). Marked 6A.3 complete. OpenSpec Apply reports 26/37 complete and 11 remaining. Next task is 6A.4.

## Change 04 HTTP client handoff

Implemented the 6A.4 typed Fetch wrapper, CSRF bootstrap and activation API. The page uses status-specific contract parsing, aborts pending requests on exit and discards proof after uncertain submission. Vite prebundles the linked CommonJS contracts for the app. Storybook excludes this optimization. Added [transport tests](../apps/web/src/shared/api/http-client.test.ts) and [activation API tests](../apps/web/src/features/activation/api/activation.api.test.ts). No new dependencies. Owner-run lint, typecheck, unit, build and browser evidence is pending. No agent-run verification, commit or publication. 6A.4 stays open at 26/37.

The owner reported only the browser suite failed. The lost-response journey passed. Confirmed activation timed out waiting for the success heading after correcting a short password. The log did not show the final status. Replaced the null-body assumption with byte-length validation for 204, added empty and nonempty stream cases and asserted the final POST status before checking the heading. The failure cause remains unconfirmed pending rerun.

The owner confirmed both reruns passed after the 204 handling change: `pnpm.cmd exec vitest run apps/web/src/shared/api apps/web/src/features/activation/api` and `pnpm.cmd exec vitest run apps/api/test/e2e/browser.test.mjs`. No detailed rerun output was supplied. Marked 6A.4 complete. OpenSpec Apply reports 27/37 complete and 10 remaining. Next task is 6A.5.

## Change 04 readiness query

Implemented 6A.5 in the health feature using TanStack Query, the shared Fetch client and status-specific Ready and Unavailable schemas. A fresh probe runs on entry with no retries or background refresh. Added [isolated component cases](../apps/web/src/features/health/ui/health-page.test.tsx) for readiness, unavailability, malformed responses, recovery, transport failure and cancellation. Both [browser journeys](../apps/api/test/e2e/browser.test.mjs) now count readiness requests throughout activation and reload. Owner-run checks are pending. No agent-run verification, commit or publication. 6A.5 remains open (27/37).

The owner reported the requested lint, typecheck, build, health and browser checks passed. Marked 6A.5 complete. OpenSpec Apply confirmed 28/37 complete and nine remaining.

## Change 04 activation form handoff

Implemented 6A.6 with a page, TanStack Form, localized feedback, strength helper, activation hook and pure reducer. The installed TanStack Form 1.33.6 broadcasts form state to a development event client that can queue snapshots. The form therefore reads the exact password from the GRID input during validation and submission and stores only advisory strength as field data. The shared Field accepts a React 19 input ref. Token and proof remain in hook refs. No credentials enter reducer actions or Query operations.

Added [reducer cases](../apps/web/src/features/activation/model/activation.reducer.test.ts) and [component cases](../apps/web/src/features/activation/ui/activation-page.test.tsx) covering manual recovery, field cleanup, stale responses, single submission, Strict Mode and both Query caches. No agent-run checks, commit or publication. Task 6A.6 remains open pending owner evidence.

The owner reported three lint warnings for comparisons of the optional password with undefined and an E2E timeout before the first password field appeared. Replaced the optional argument with explicit check and submit operations. Included lazy activation dependencies in Vite optimization to prevent a late dependency reload from losing the link. The timeout cause is unconfirmed. Both journeys now report only document and error counts and relevant API status codes on initial form failure. Await owner rerun.

## Change 04 implementation checkpoint

The owner confirmed that lint, typecheck, activation tests and the browser suite passed on rerun. No detailed output was supplied. Marked 6A.6 complete. OpenSpec Apply reports 29/37 complete, with 6A.7 and groups 6 and 7 remaining. The owner authorized one local intermediate commit on change/bootstrap-admin-account for the accumulated Change 04 work since fbbe6d5, including the approved frontend architecture revision. Full verification, publication and archive remain pending.

## Change 04 frontend integration handoff

Resumed at local checkpoint cb616da. For 6A.7, added [route integration](../apps/web/test/integration/routes.test.tsx) using isolated application instances and [architecture cases](../apps/web/test/integration/architecture.test.ts). Extended the Vite production guard to test modules and included web integration tests in TypeScript. Documented [test locations and commands](../README.md#frontend-test-layout). Existing browser journeys, colocated cases, ESLint boundary fixtures and GRID baselines remain in place.

Owner-run lint, typecheck, build, frontend and boundary cases, Storybook and E2E evidence is pending. No agent-run verification, new commit or publication. 6A.7 remains open at 29/37.

The owner reported that all requested 6A.7 checks passed, including lint, typecheck, builds, Storybook, frontend and boundary cases and the browser suite. Marked 6A.7 complete. OpenSpec Apply reports 30/37 complete and seven remaining. No separate Linux baseline result was supplied.

## Change 04 HTTPS handoff

Task 6.1 builds on the working HTTPS proxy and isolated browser origin. Extracted the Vite startup guard, checked loopback certificate identity and validity, and added [configuration cases](../apps/web/test/integration/local-https.test.ts) for origin, bind settings, unusable material, Storybook and build isolation. Extended [provisioning checks](../apps/api/test/integration/bootstrap.test.mjs) for invalid origins and explicit ports. The browser suite now checks the actual origin, issued link, strict port, secure context and headers. See [local setup](../README.md#local-https-and-origin-checks).

The first owner-run typecheck reported four TS2345 errors because TypeScript inferred void for the throwing TLS fixture. Added an explicit never return type. The owner then confirmed that all requested 6.1 checks passed, including lint, typecheck, build, targeted Vitest suites and independent Storybook startup. Marked 6.1 complete (31/37). Next is 6.2. No agent-run verification, commit or publication.

## Change 04 activation form handoff

Resumed 6.2 from `2dadcbe`. The GRID field announces description changes. The submit button now depends on pending state alone so that password managers can fill the DOM without a change event. TanStack Form validates the actual input before any activation request. The [component tests](../apps/web/src/features/activation/ui/activation-page.test.tsx) simulate paste and silent autofill, check local Unicode strength feedback, all three policy messages and renewed proof on both POSTs. These simulations do not exercise a specific password manager or system clipboard.

Added [route tests](../apps/web/test/integration/routes.test.tsx) for manual recovery during initial CSRF acquisition and validation. The new [HTTPS journey](../apps/api/test/e2e/browser.test.mjs) changes one outgoing proof to trigger a real API refusal, then checks the request sequence, empty form and explicit resubmission. Existing fragment cleanup and Strict Mode checks remain in place.

The owner reported that the requested 6.2 checks passed, including lint, typecheck, build, frontend and browser suites, Storybook build and catalog tests. Marked 6.2 complete (32/37). HEAD at handoff was `c1cbec6`. No separate Linux visual baseline result was reported. Next is 6.3.

## Change 04 recovery handoff

Task 6.3 previously displayed Retry-After while allowing an immediate retry. The [activation hook](../apps/web/src/features/activation/model/use-activation.ts) now releases the retry button after the server wait without starting a request. The reducer guards the wait and retains uncertainty during further checks. Russian feedback covers an unconfirmed outcome even when the server returned a 5xx response.

Expanded [route coverage](../apps/web/test/integration/routes.test.tsx) for 400, 403, 429, 500 and 503. The [browser suite](../apps/api/test/e2e/browser.test.mjs) adds a synthetic 429 on double submission and interrupts a manual check between the existing pre-commit and post-commit failures. It checks empty entry, request counts, reload and browser storage including the anonymous session cookie. The synthetic throttle exercises client behavior only.

The owner reported that lint, typecheck, build, activation and frontend integration tests and the browser suite passed. Marked 6.3 complete (33/37). Next is 6.4. No agent-run verification, commit or publication.

## Change 04 GRID handoff

Resumed task 6.4 at `e2c1f7f`. Documented the [recipient journey](../README.md#recipient-journey). The form returns focus to the password field after validation errors. The [HTTPS suite](../apps/api/test/e2e/browser.test.mjs) now uses [shared GRID checks](../apps/web/test/browser/grid.mjs) for four widths in two font modes, including the root, form, correction, confirmation and reload. Keyboard checks cover forward and reverse focus, Space and Enter. Activation pages are excluded from screenshot capture.

The catalog still compares the existing 20 approved PNGs on Linux. No reference images were changed. Owner-run frontend, browser and catalog checks are pending. Record the Linux comparison separately from Windows results. No agent-run verification, commit or publication.

The owner reported four passing browser journeys and one failure at 360 px with blocked fonts. The activation form heading exceeded its box. The original diagnostic did not distinguish horizontal and vertical overflow. Matched the activation heading line height to the GRID display ratio of 1.3 and added scroll and client dimensions to diagnostics without changing tolerances.

The owner reported that the local 6.4 checks passed after the heading fix. The Base UI module directive warning remained non-blocking. The approved baseline directory has the same Git tree at `e2c1f7f` and `677ef27`. No separate Linux rendering comparison was reported. Track that evidence under 7.2. Marked 6.4 complete (34/37). Next is 7.1.

## Change 04 isolated handoff

Resumed 7.1 from `f697b02`. Extended the [browser suite](../apps/api/test/e2e/browser.test.mjs) with a redirected CLI process check and a synthetic command-handler journey through trusted HTTPS to activation and replay. The positive case supplies answers in memory without recording an interactive OS terminal. The [fixture](../apps/api/test/fixtures/activation-evidence.mjs) checks normalized account identity, token digest and lifetime, exact Argon2id verification, atomic timestamps, event grouping and the independent replay denial. The suite also checks headers, storage, console and URL markers and changes in local report metadata. See [scope and commands](../README.md#isolated-administrator-handoff).

The owner reported a lint warning on the optional password check and a failed Origin assertion in the synthetic browser journey. Changed the fixture to use a type check and read the complete Playwright request headers with `request.allHeaders()`. The exact origin comparison and server protections remain unchanged. The owner confirmed the checks passed after the fixes. Marked 7.1 complete (35/37). Next is 7.2. No agent-run verification, commit or publication.

## Change 04 full verification handoff

Prepared 7.2 on top of `d3e75cb`. The [local runner](../scripts/verify-full.mjs) adds strict validation, two redacted Gitleaks scans, the dependency audit and a Linux catalog comparison to the existing workspace checks. The [catalog](../apps/web/catalog.mjs) counts exact reference matches. The [owner command](../README.md#full-local-review-on-windows) is `pnpm.cmd run verify:full`. The runner and documentation are working-tree edits. The run summary records HEAD and a digest of the actual source tree.

The owner's first `pnpm.cmd run verify:full` on Windows at `d3e75cb` with working-tree edits (summary `verification-1797757647416.json`) passed frozen installation, both strict OpenSpec validations, both Gitleaks scans and the high-severity dependency audit. The workspace gate exited 1 at Vitest. Linux PNG comparison was skipped. The cache flagged only scripts/api-boundaries.test.mjs (5294 ms for the file). The owner reported a passing isolated rerun (560 ms). File durations do not prove an individual timeout.

Moved ESLint configuration loading into beforeAll in both boundary suites and asserted that each rule is enabled at error severity. The 30-second allowance applies only to setup. Individual import cases retain their standard timeout.

The owner reran `pnpm.cmd run verify:full` on Windows with Node 22.24.0 on 2026-12-20 from 09:12:54 to 09:15:33 UTC. Local summary `test-results/verification-1797757974905.json` records HEAD `d3e75cbda2deaf2296c8dc003b7806a0b2c10604` plus working-tree edits, source digest `f14a2e7cccfad5aa71f2a544440533ba61b575d36debc9d0a51930882935d7c5`, unchanged during the run. All eight gates exited 0 with no skips.

- `pnpm install --frozen-lockfile`, `openspec validate bootstrap-admin-account --strict` and `openspec validate --all --strict` passed.
- Gitleaks v8.24.2 passed `git /repo --redact` and `dir /source --redact`. The `pnpm audit --audit-level high` gate passed. The summary does not report lower-severity counts.
- `pnpm verify` passed lint, type checking, builds, Storybook, Vitest including both boundary suites and the browser bundle marker check.
- Linux `pnpm storybook:test` passed on Playwright 1.66.0 Noble with the host-built catalog, including all 20 exact PNG comparisons.

Marked 7.2 complete (36/37). The next task is the 7.3 evidence matrix and review. No hosted CI result, commit or publication is claimed.

## Change 04 scenario review

Reviewed checkpoint `850de11` against the approved deltas, durable specifications and the recorded 7.2 run. The [matrix](verification/bootstrap-admin-account.md) maps all 17 delta requirements and 75 scenarios, plus 42 durable scenarios. The review classifies 42 delta scenarios as direct and 33 as partial. For regressions, 41 are direct and one is partial. Partial rows identify unverified conditions. The eight successful gates do not establish every assertion.

The [review](verification/bootstrap-admin-account.md#review-findings) flags attempt IDs for rolled-back inserts, error translation for CSRF issuance, shared single-connection race fixtures and an ambiguous startup regression. These findings come from source inspection. No new test failure was observed or inferred. The owner has not yet reviewed the findings. Task 7.3 remains open at 36/37. No automated checks, commit, publication or archive during this review.

## Change 04 review remediation

The owner requested R1 and R2 fixes, stronger R3 and R5 tests and follow-up on all remaining partial rows. Work continues under the approved Change 04 scenarios. The [follow-up inventory](verification/bootstrap-admin-account.md#working-tree-follow-up) identifies the new assertions. The working tree also records malformed activation POST refusals before controller dispatch and retries counter acquisition if cleanup deleted the conflicting row. The original risks came from source review. No failing execution or successful rerun is claimed.

The owner retains control of verification. Next run `pnpm.cmd run verify:full`, record the new source digest and gate outcomes, inspect any missing or skipped cases, then reassess coverage and review R4. Task 7.3 remains open at 36/37. No commit, publication or archive authorized.

## Change 04 remediation rerun

On 2026-12-20 the owner ran `pnpm.cmd run verify:full` at `850de11` with working-tree edits. Local summary `verification-1797774761237.json` records unchanged digest `6780d8bd4963be8dd39109b72df01016e2789e23ee4591f60677537d007ee3d5`. Six gates passed, workspace verification failed at Vitest (225 passed, 2 failed) and the Linux comparison was skipped.

AuditWriter read createsObject before validating an undefined primary. The fix validates the complete identity first and removes candidate IDs only from the rollback projection. Added unit coverage. The missing DATABASE_URL case returned null status without error or signal details. The cause remains unknown. The test now preserves selected OS variables, allows 30 seconds for the child process and compares error code, signal and exit status without exposing the environment. The expected exit remains 1. These edits await owner rerun. Task 7.3 stays open.

## Change 04 local verification after fixes

The owner reported success. Local summary `test-results/verification-1797775082205.json` confirms all eight gates passed with no gate skips on Windows, Node 22.24.0, 2026-12-20 13:58:02–14:00:44 UTC. HEAD was `850de110d64e2d1569b09d034b0ac0d0632022cf` plus working-tree edits. Source digest `40465afb5ba040a1746404727435b87f8641782359f833372f1eb62d8468a407` remained stable. Frozen installation, both strict validations, both Gitleaks scans, dependency audit, workspace verification and Linux visual comparison passed. The summary contains no individual test counts or skipped-case totals.

After the run the [matrix](verification/bootstrap-admin-account.md) was reassessed against the test assertions. Of 75 delta scenarios, 73 have direct evidence and two retain schema limitations. All 42 regressions have direct evidence. B11 requires a future role transition and A03 a different token purpose to exercise their remaining branches. Review these limits and R4 with the owner before closing 7.3. No hosted CI, commit, push or archive approval is inferred.

## Change 04 final review approval

The Product Owner explicitly accepted the [final review](verification/bootstrap-admin-account.md#owner-review) and approved closing task 7.3. All 37 Apply tasks are complete. B11 and A03 retain partial evidence for states the current schema excludes. The owner accepted those limits and the R4 operational limitations for the MVP. The approved requirements remain unchanged.

The owner subsequently authorized one local implementation commit on `change/bootstrap-admin-account` for the reviewed fixes, tests and evidence. Push and draft PR require separate authorization. Hosted CI and archive remain pending.

## Change 04 draft PR verification

The owner authorized push and draft PR creation. Published `change/bootstrap-admin-account` at `cd08907cad3374a3dc7b1d6d625f3d5df0cf7847` as [draft PR #4](https://github.com/StanislavXmov/test_sdd/pull/4) targeting master. [GitHub Actions](https://github.com/StanislavXmov/test_sdd/actions/runs/50635769939/job/156244540474) failed at the test step of `pnpm verify` on 2026-12-20.

Two [browser cases](../apps/api/test/e2e/browser.test.mjs) failed before the target assertions. The CLI-to-HTTPS journey exceeded the eight-second [readiness response wait](https://github.com/StanislavXmov/test_sdd/blob/cd08907/apps/web/smoke.mjs#L20). The throttled double-submit journey recorded zero document responses and no CSRF or validation responses when opening the form. The cause remains unknown. Preserve private diagnostics and investigate before archive. The local verification record remains separate. No further commit, push, archive or merge was authorized.

## Change 04 browser CI follow-up

The owner requested diagnosis and remediation of the PR #4 failures. The CLI journey timed out while waiting for the first browser readiness response, including Vite module loading. The throttling case failed in 3.272 seconds, before the eight-second limit and before installing its synthetic 429 handler. The original sanitized trace cannot identify the navigation error. Cold startup and development reloads are plausible contributors, not confirmed causes.

The [test server](../apps/web/smoke.mjs) disables HMR and its WebSocket only for browser tests. Initial navigation and readiness now share a 30-second startup budget and both promises have rejection handlers from the start. The normal eight-second action timeout, API readiness deadline, TLS verification and request assertions remain unchanged. The [activation helper](../apps/api/test/e2e/browser.test.mjs#L43) reports only the phase, fixed error category, counters and HTTP statuses. No retries or skips were introduced.

Await owner-run browser and full verification. A separate commit and push require owner authorization. Confirm hosted verification on the new revision before archive.

## Change 04 browser fix local verification

The owner reported success. Local summary `test-results/verification-1797777966997.json` confirms all eight gates passed with zero gate skips on Windows with Node 22.24.0 on 2026-12-20 from 14:46:06 to 14:48:56 UTC. The run covered the browser harness edits on HEAD `cd08907cad3374a3dc7b1d6d625f3d5df0cf7847`. Source digest `e5b06669e192fff72fa4108efe25b4860f9369bf0c07ca45d4d298b1ad7a9a37` remained stable. The Linux gate compared 20 catalog PNGs. The browser journeys ran in the host workspace gate. No standalone browser run or individual test counts are inferred.

The local pass does not establish the cause of the earlier CI failures. The owner authorized one commit and push of the browser CI fixes to PR #4. Verify the updated revision in GitHub Actions before requesting archive approval.

## Change 04 browser fix hosted result

Pushed `865df78210f2a00a4f7ed8b6e1c8a4c556d62253` to draft PR #4. [Workspace verification](https://github.com/StanislavXmov/test_sdd/actions/runs/50640094667/job/156258110213) failed after 3m56s. Three of seven browser cases timed out at the shared 30-second readiness response wait before activation (CLI handoff, CSRF renewal and GRID with fonts enabled). The double-submit failure did not recur in this run. Determine whether the root page issues the request and whether the proxy receives a response, using sanitized diagnostics. Archive remains pending.

## Change 04 Vite startup isolation

The owner requested a fix after investigating the alternating readiness failures. Optimizer invalidation remains a hypothesis. Neither previous CI log establishes a script 504. The [browser harness](../apps/web/smoke.mjs) now creates a separate temporary cache for each Vite server, disables dependency discovery, adds five imports to the four configured dependencies and transforms both the entry and the dynamically imported provider module before Chromium starts. The test plugin disables the file watcher after configuration merge and leaves WebSocket support enabled. Development settings and the existing developer cache are unchanged.

[Readiness diagnostics](../apps/web/test/browser/readiness.mjs) start before navigation. The browser has 30 seconds to initiate readiness during startup. The test follows the first request to its response or cancellation under the application Fetch deadline. Failure reports retain fixed phase labels, heading visibility, counts, document and script error statuses, an outdated dependency count and proxy activity. [Synthetic tests](../apps/web/test/browser/readiness.test.mjs) distinguish a stale optimized dependency from other 504s and a cancelled request after forwarding. They also check listener cleanup and exclusion of private markers.

No agent-run checks. Await owner-run full verification and fresh hosted results after separate commit and push authorization. Compare isolated and serial runs if the parallel run still fails. No archive or merge approval.

## Change 04 Linux catalog import

Owner summary `verification-1797781253949.json` on `865df78` plus Vite isolation edits records seven passing gates including `pnpm verify`. The Linux catalog failed before PNG comparison. Importing checkTypography from smoke.mjs pulled in readiness.mjs, which was absent from the container mounts.

Moved the unchanged typography assertion to [grid.mjs](../apps/web/test/browser/grid.mjs), already mounted for the catalog. Both callers use the shared helper and the [runner](../scripts/verify-full.mjs) no longer mounts the application smoke harness. Await owner-run full verification. No agent-run checks or publication.

## Change 04 local catalog rerun

The owner reported success. Local summary `verification-1797781549425.json` confirms all eight gates passed without skips on Windows with Node 22.24.0 on 2026-12-20 from 15:45:49 to 15:48:46 UTC. The working tree based on `865df78210f2a00a4f7ed8b6e1c8a4c556d62253` included the isolated Vite harness and catalog import fix. Digest `b8924139617c8f44c3366032c6e26761f8ee6f6ede938a5d1d5d973c53b25fd9` remained stable. Both `pnpm verify` and the Linux comparison of 20 approved PNGs exited 0. The owner authorized one commit and push of the tested changes to PR #4. Review the new hosted run before archive.

## Change 04 hosted script failures

Published `1370e147bd9883565eb073d31258a94925fc4e34` to draft PR #4. [Hosted verification](https://github.com/StanislavXmov/test_sdd/actions/runs/50646602833/job/156278510965) reported 228 passed and 2 failed. The throttled double-submit and blocked-font GRID journeys received HTTP 200 for the document but reported two and three failed script requests respectively. Neither emitted a readiness request or recorded a proxy forward, HTTP script error or outdated dependency response. The failure reason and affected module identities remain unknown. Investigate sanitized browser network failure codes before archive.

## Change 04 browser serving modes

The owner requested a fix for the hosted script failures. Five [browser journeys](../apps/api/test/e2e/browser.test.mjs) now serve the existing web build through Vite preview, reducing the number of JavaScript requests and avoiding runtime dependency optimization for those cases. The development proxy journey still uses the real Vite dev server through activation, lost-response recovery and reload. The [harness](../apps/web/smoke.mjs) checks the selected entry point. Both modes retain the loopback origin, trusted TLS, same-origin API proxy, headers and browser assertions. No retry or timeout changes.

Script request failures at readiness and activation now include a bounded list of module categories and Chromium failure codes. A [synthetic test](../apps/web/test/browser/readiness.test.mjs) covers URL, query and fragment redaction. The previous run did not capture the underlying network error, so the cause is unconfirmed. No agent-run checks. Await owner-run full verification and separate authorization for commit and push to PR #4.

## Change 04 route test synchronization

The owner reported 230 of 231 tests passed. Only the jsdom root-to-activation case failed, with the old root status still visible. The 33 passing files included the browser journeys. Local summary `verification-1797782811143.json` records a failed workspace gate and skipped Linux comparison.

The [navigation helper](../apps/web/test/integration/routes.test.tsx#L36) discarded the navigation promise. It now starts navigation inside React act, waits for the router commit after act can flush the render, then checks the resolved path. The original missing-link text and request count assertions remain unchanged. The log does not establish how long the lazy module took to load. No agent-run checks. Await owner-run full verification.

## Change 04 experiment retrospective

The owner judged the AI-assisted SDD process unsuccessful and requested a [detailed retrospective](sdd-retrospective.md). It distinguishes delivery failures, assistant-induced regressions, missing measurements and unresolved causes. It covers the three published CI failures through `1370e14` and eight retained local summaries. Token totals and active owner effort remain unavailable. Recommendations are proposals only. The report does not authorize implementation, publication, archive or a roadmap change.
