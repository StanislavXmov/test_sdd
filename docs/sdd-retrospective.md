# Why the AI-assisted SDD experiment fell short

**Assessment as of 2026-12-20 · Change 04 · Draft PR #4**

The owner judged the process unsuccessful because repeated intervention, verification and AI usage had not produced a dependable result. The record supports that assessment for this project. The team delivered foundations, but no employee could book a room. The first administrator change lacked a passing hosted revision. The experiment also lacked the measurements needed to demonstrate savings or compare later rule changes.

This assessment covers the repository through `1370e14`, the reported local follow-up and the [experiment log](experiment.md). It records a negative outcome at this checkpoint. It grants no approval to abandon the product, change scope, archive, merge or publish.

## 1. Three questions with different answers

| Question | Evidence | Assessment |
| --- | --- | --- |
| Could OpenSpec preserve decisions and support review? | Three archived changes, four durable specs, documented handoffs, scenario evidence and a recoverable approval history. | Useful in this role. |
| Could the AI-assisted process deliver a verified product increment with acceptable owner effort? | The owner identified architecture drift, ran repeated checks and returned failure logs. All three recorded hosted runs for Change 04 failed. | Failed the owner's practical acceptance criterion. |
| Did SDD reduce cost or make later business rule changes easier? | Missing usage counters, incomplete effort records, no comparable baseline, no completed MVP or follow-on rule change. | The evaluation failed to establish either effect. |

These are retrospective judgments. The project did not set a numerical threshold for acceptable token consumption or owner effort. There is no basis for claiming that another method would have delivered faster.

## 2. What the project actually delivered

The [approved roadmap](exploration/roadmap.md) has 24 steps. Core booking first becomes demonstrable at step 10, the functional MVP at 22 and release readiness at 24. Three merged steps cannot be translated into a percentage of product effort.

| Step | Result | What it taught us |
| --- | --- | --- |
| [01 · Workspace](verification/initialize-application-workspace.md) | [Merged](https://github.com/StanislavXmov/test_sdd/pull/1) as `30de41c`. | A reproducible workspace, health probes and CI were established. An unavailable Testcontainers method required correction. |
| [02 · GRID](verification/establish-grid-foundations.md) | [Merged](https://github.com/StanislavXmov/test_sdd/pull/2) as `a69f1f6`. | Typography and focus issues were corrected. The owner accepted 20 visual baselines. A deliberate mismatch demonstrated that the gate could reject a regression. |
| [03 · Audit](verification/establish-audit-trail.md) | [Merged](https://github.com/StanislavXmov/test_sdd/pull/3) as `677ef27`. | Integration testing caught a denial classification defect across module instances. The [master run](https://github.com/StanislavXmov/test_sdd/actions/runs/50340719654/job/155292243052) passed. |
| [04 · Administrator bootstrap](verification/bootstrap-admin-account.md) | [Draft PR](https://github.com/StanislavXmov/test_sdd/pull/4), 37 tasks checked, hosted checks failing. | Local evidence supports important behavior. Delivery remains blocked. Sign-in, employee provisioning and booking are later steps. |

The roadmap deliberately prioritized prerequisites. That deferred feedback about the central product risk, whether two employees can reliably book rooms without conflicts. By the time the process became costly, it had tested substantial infrastructure and very little of that user outcome.

## 3. Where the workflow broke down

### The first account change combined too many independent risks

The [proposal](../openspec/changes/bootstrap-admin-account/proposal.md) combined one-time CLI provisioning, operator recovery, token lifecycle, password policy, audit, rate limiting, concurrency, HTTPS migration and a browser workflow. Review expanded the initial 15 requirements, 59 scenarios and 29 tasks to 17, 75 and 30. Frontend work subsequently raised the task count to 37 without changing the 75 scenarios.

Each concern had a rationale. Putting them in one review unit left many possible causes when a check failed. The first recorded hosted run for the change came after local task completion. A small early HTTPS journey on the target Linux runner could have exposed environment differences before six browser journeys depended on the same startup path.

### The assistant failed to apply an existing decision

At 23/30 tasks the owner questioned a combined activation component and direct HTTP calls. [ADR 0003](decisions/0003-browser.md) had already selected TanStack Router, Query and Form. The [review record](experiment.md#change-04-browser-architecture-review) says none was in the web manifest at that checkpoint. The owner then reviewed F1–F8 and approved [ADR 0009](decisions/0009-frontend-module-architecture.md) and seven additional tasks.

Some of that work defined new boundaries. The missing dependency check was avoidable. The assistant should have compared the first implementation plan and package manifest with the accepted architecture before writing the browser flow. The owner became the detector of a discrepancy that the repository already contained enough information to identify.

### Task completion obscured delivery status

The initial matrix mapped every row but only 42 of 75 delta scenarios and 41 of 42 regressions had direct assertions. Review found rollback identity and CSRF error issues. Concurrent requests sharing one database connection could not establish the intended lock races. A startup test could exit on unrelated invalid settings.

The follow-up increased direct evidence to 73 of 75 and 42 of 42. B11 and A03 remain partial because the schema excludes a second role and another token purpose. The owner explicitly accepted those limits and R4. These counts describe the scope of assertions. They do not measure code coverage, pass probability or production readiness.

The [workflow](exploration/git-workflow.md) places hosted checks after publication. Closing Apply after owner review was consistent with that sequence. The assistant's reporting gave the 37/37 figure too much weight when describing readiness. A better headline would have stated the exact revision, environment, outstanding release gates and whether the user journey was deliverable.

### Diagnosis lagged behind attempts to fix the problem

| Hosted revision | Observed failure | What the evidence permits |
| --- | --- | --- |
| [cd08907](https://github.com/StanislavXmov/test_sdd/actions/runs/50635769939/job/156244540474) | Two browser failures. CLI handoff exceeded the eight-second readiness wait. Double submission stopped before the activation document was observed. | No request-level diagnosis of the first failure. The second case finished in 3.272 seconds, so the same timeout could not explain both. |
| [865df78](https://github.com/StanislavXmov/test_sdd/actions/runs/50640094667/job/156258110213) | Three readiness waits expired after 30 seconds. The double-submit case passed. | Increasing the startup allowance and disabling HMR and WebSocket did not stabilize the suite. This run cannot isolate the effect of either change. |
| [1370e14](https://github.com/StanislavXmov/test_sdd/actions/runs/50646602833/job/156278510965) | 228/230 tests passed. Two journeys received HTML 200. Two and three script requests failed respectively. Both recorded zero readiness requests and zero proxy forwards. | The observed failures occurred before the readiness API call. No script HTTP error or stale dependency 504 was recorded. The underlying browser network error was still unknown. |

The assistant should have captured sanitized request failure codes and module categories on the first failure. Instead, it changed several variables across runs, including startup timing, HMR, caching, dependency discovery and pre-transformation. A new combination of passing and failing cases could not identify which change mattered. A cache race remained a hypothesis. The third run provides no evidence that a slow PostgreSQL probe caused those two failures.

The latest working tree serves five journeys from the build and retains one real development proxy journey. The local browser file passed. A jsdom navigation case failed separately. The test helper discarded the router promise, so a DOM assertion could start before navigation settled. The revised helper still needs verification. A successful preview run alone cannot establish that the development server issue has been fixed.

### Corrective work introduced regressions

* The assistant read `createsObject` before validating the primary audit object. An existing negative test caught the resulting TypeError. The correction validates identity before stripping the candidate ID from the attempt.
* The assistant added a readiness import to the smoke module without tracing its transitive use by the Linux catalog. The container lacked the new module. Moving typography into the shared GRID helper restored the local gate.
* A startup child returned null status without enough diagnostics to distinguish timeout from process failure. A later pass did not establish the initial cause. The jsdom failure likewise has no demonstrated causal link to the preview change.

These examples separate confirmed assistant-induced defects from unexplained failures and pre-existing test weaknesses. Counting every failed run as a new product defect would overstate the evidence.

## 4. Cost and owner workload

Eight retained local full-run summaries on 2026-12-20 cover different source snapshots. The local IDs below identify ignored files under `test-results/verification-<id>.json`. Their aggregate execution time was **19 minutes 15 seconds**. This excludes unrecorded commands and most human or AI work. It cannot be treated as owner labor time.

| Local ID | Base HEAD | Digest prefix | Workspace | Linux catalog |
| --- | --- | --- | --- | --- |
| 1797757647416 | d3e75cb | 7006eb8c | Failed | Skipped |
| 1797757974905 | d3e75cb | f14a2e7c | Passed | Passed |
| 1797774761237 | 850de11 | 6780d8bd | Failed | Skipped |
| 1797775082205 | 850de11 | 40465afb | Passed | Passed |
| 1797777966997 | cd08907 | e5b06669 | Passed | Passed |
| 1797781253949 | 865df78 | 13673407 | Passed | Failed |
| 1797781549425 | 865df78 | b8924139 | Passed | Passed |
| 1797782811143 | 1370e14 | e93fbef9 | Failed | Skipped |

Four full runs passed. Each source digest differs. Local runs used Windows for application tests and a Linux container for catalog comparison. Hosted CI ran the application tests on Linux. A matching base commit does not establish that the working tree, environment or tested artifact was identical. These observations cannot yield a flakiness rate.

After reporting lingering processes, the owner retained control of test execution. Respecting that boundary was required. The assistant still controlled the quality of each diagnostic request. Repeated broad reruns, manual log transfer, architectural review and separate corrections consumed owner attention. Required publication approvals and avoidable debugging round trips should be counted separately. The origin of the lingering processes was never established.

The committed diff from `677ef27` to `1370e14` spans 11 commits, 120 files, 7,284 insertions and 146 deletions. Of the insertions, 1,599 were in documentation and OpenSpec artifacts, including 417 in the experiment log and 411 in the verification report. The lockfile accounted for 806. These figures can be reproduced with `git diff --numstat 677ef27 1370e14` and `git rev-list --count 677ef27..1370e14`. Documentation includes README, AGENTS, PROJECT_STATUS, docs and openspec paths. Line counts indicate maintenance surface only. They are unsuitable for estimating tokens, cost or productivity.

## 5. Why the experiment cannot answer its original economic question

The [measurement protocol](experiment.md#measurement-protocol) requested phase timing, waiting time, clarifications, rework, mismatches, regressions, maintenance effort and actual token counters. The log captured useful checkpoints and individual incidents. It did not consistently separate active effort, tool waits and approval waits or supply complete token counters. No comparable implementation without SDD was measured.

The owner can reasonably reject the observed workload. The record cannot quantify token waste, assign a percentage to OpenSpec, or establish that a lighter process would have saved a specific amount. The intended comparison between initial MVP development and later business rule changes was never reached. That missing comparison is a failure of the experiment even if a future CI run passes.

## 6. Decisions for a possible second experiment

These are recommendations for owner review. The approved roadmap and workflow remain in force.

1. **Define success before implementation.** Choose a demonstrable booking outcome, a maximum owner effort and an actual token or cost budget. Record the counters at each phase boundary. If the counters are unavailable, remove cost savings from the claims being tested.
2. **Compare like with like.** Use two comparable changes with the same delivery gates, model and environment. Record differences in scope. Include one later rule change and the cost of updating existing specs and tests.
3. **Test integration risk early.** Exercise one vertical journey on the target runner before expanding coverage. Verify architecture against the manifest and a small working example. Preserve the existing security and approval requirements.
4. **Separate evidence states.** Report task completion, direct and partial assertions, local run digest, hosted commit, merge and product demonstration independently. Keep the experiment log append-only and the handoff short. Link to evidence instead of rewriting it across files.
5. **Stop speculative repair cycles.** After a failure with insufficient evidence, collect sanitized diagnostics and repeat the same revision under one changed condition. Record the prediction and result. If the evidence still cannot discriminate among explanations, stop and present the uncertainty before spending more owner time.
6. **Keep the useful assets.** Retain the merged foundations, accepted business scenarios, constraint tests, audit safeguards and regression checks. Reassess the size of the next increment before adding more process.

**Conclusion.** The process produced reviewable artifacts and exposed real defects. It failed to deliver the product outcome within the owner's tolerance for effort, failed to establish reliable hosted verification of Change 04, and failed to measure the cost comparison it set out to make. A green build would resolve one delivery obstacle. It would leave the missing product and economic evidence unresolved.
