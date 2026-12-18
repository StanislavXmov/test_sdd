# Project instructions

Evaluate OpenSpec during AI-assisted MVP development and later business rule changes. Communicate in Russian. Write code, identifiers and technical artifacts in English.

## Resume

Start with [PROJECT_STATUS.md](PROJECT_STATUS.md) and check the current branch and working tree. This public educational project is a single-company meeting room booking service. Use synthetic data only. The MVP audit and roadmap are approved. Check the latest approval record before starting another change. Read the [project map](README.md) and only the relevant topic files. Do not restart the discovery questionnaire.

Treat discovery notes as planning context. When a change is authorized, move agreed behavior into OpenSpec scenarios and technical decisions into design.md. Replace overlapping notes with references as specifications become authoritative. Do not treat option selections as approval to implement.

Read README.md for shell setup and commands, docs/experiment.md for handoff, and openspec/config.yaml for schema guidance. Run `openspec.cmd list --json` and `openspec.cmd list --specs`. Read relevant specs, the active change and its approval record before editing. Missing approval means pending.

- .tools/ pins development tools. .agents/skills/ contains OpenSpec workflows and project skills.
- From step 02, use [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/SKILL.md) when writing or reviewing React components and Storybook examples. Apply guidance relevant to the Vite client. Skip Next.js-specific rules and preserve approved OpenSpec scenarios, GRID and ADRs.
- openspec/specs/ holds current requirements. openspec/changes/ holds proposed deltas, tasks and design decisions. Preserve history in changes/archive/. Do not duplicate requirements here.
- Update README with tested run, build, lint, analysis and test commands as they become available.

## Backend architecture

[ADR 0008](docs/decisions/0008-backend-module-architecture.md) was accepted for Change 03. Follow these conventions for backend work.

- Group NestJS code by feature in `apps/api/src/modules`. Keep shared helpers in `common`, technical integrations in `infrastructure` and business rules in their feature.
- Use relative imports inside each feature and aliases to its public `index.ts` across features. Enforce boundaries with ESLint. Preserve workspace package names.
- Colocate unit specs. Separate integration tests, E2E tests and fixtures under `apps/api/test`. Exclude tests from production builds.

## Workflow

1. Use openspec-explore to establish users, outcomes, constraints, risks, alternatives and exclusions. The Product Owner decides scope and critical architecture.
2. Use openspec-propose for significant changes. Follow CLI instructions and prepare proposal.md, design.md, testable spec scenarios and tasks.md. Record decisions, alternatives and consequences in design.md. Run `openspec.cmd validate <change-id> --strict`. Present the plan.
3. Wait for explicit Product Owner approval of the specification before openspec-apply-change. Record approval and scope in the experiment log. Implement only approved tasks in small increments. Check off completed work. Pause affected tasks on contradictions or scope changes and seek resolution.
4. Verify each scenario against code and automated tests. Cover boundaries, failures and regressions. Run build, tests, lint, static analysis and strict validation. Review logic, security, performance, compatibility and maintainability. Report evidence by requirement, failures, gaps and skipped checks. CLI validation alone cannot verify behavior.
5. After successful verification and separate explicit owner approval, use openspec-archive-change with spec synchronization. Inspect resulting specs, validate all, update documentation and record results.

Follow the [Git workflow](docs/exploration/git-workflow.md). Obtain explicit authorization for each commit, push and merge. Link significant architecture choices to [ADRs](docs/decisions/README.md) and map every approved scenario to evidence using the [test plan](docs/exploration/testing.md).

Prefer simple, cohesive modules, clear names and minimal dependencies. Avoid speculative abstractions and duplication. Validate untrusted input and keep secrets out of files and logs. Preserve existing work. No destructive actions, commits or pushes without explicit permission.

Update PROJECT_STATUS.md at handoffs with the current phase, approvals, outstanding decisions and next action. Update the experiment log at phase transitions and handoffs. Distinguish proposals from approvals. Never infer metrics from missing observations.
