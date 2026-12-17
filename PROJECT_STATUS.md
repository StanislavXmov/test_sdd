# Project status | Change 01 locally verified

**2026-12-17 · Branch `change/initialize-application-workspace` · Next action — review the [verification report](docs/verification/initialize-application-workspace.md) before requesting publication.**

Start with `git status -sb` and `git log -1 --oneline`. This checkpoint is local. Do not assume master or origin includes it.

## Settled scope

The owner approved the [MVP audit and D1–D5](docs/exploration/mvp-audit.md), milestones A–C and the [24-step roadmap](docs/exploration/roadmap.md) with one active change at a time. Preserve the [product](docs/exploration/product.md), [security baseline](docs/exploration/security.md), [boundary scenarios](docs/exploration/edge-cases.md) and [seven ADRs](docs/decisions/README.md). The [experiment log](docs/experiment.md) records successful fresh-session recovery.

## Authorization and inventory

The owner approved Change 01 at `dc22610`, requested Apply and authorized a separate local implementation commit. All 12 tasks are checked. Local verification and strict validation passed. Six moderate audit findings remain. There are no durable specs. No push, PR, merge or archive is authorized.

## Resume

1. Follow [AGENTS.md](AGENTS.md) and verify the inventory with [README](README.md) commands. Discuss in Russian and write technical artifacts in English.
2. Consult the [remaining decisions](docs/exploration/open-questions.md) by step. Do not repeat discovery or the MVP audit.
3. Follow the [Git workflow](docs/exploration/git-workflow.md) and [test plan](docs/exploration/testing.md). Link evidence to the implementation revision once available. Hosted CI and separate archive approval are pending.
