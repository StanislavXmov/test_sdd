# GitHub Flow and OpenSpec | Explore

[GitHub repository](https://github.com/StanislavXmov/test_sdd) uses `master`. GitHub Actions is the selected CI platform. No workflow files or branch protection settings are established by this document.

## Lifecycle for significant changes

1. Explore and propose through the official OpenSpec workflows. Review the proposal, design, spec deltas and tasks with the Product Owner. Keep planning work off the shared master branch.
2. After explicit specification approval, use `change/<openspec-change-id>` for the change. Carry planning artifacts into the same branch. Implement only approved tasks and update their status.
3. Run local verification. Link one pull request to the change, relevant ADRs, [scenario evidence](testing.md), limitations and any skipped checks. Use Conventional Commits and a descriptive PR title.
4. Review CI results. Obtain separate archive approval after successful verification. Archive through OpenSpec, synchronize durable specs, inspect the diff and rerun checks on the final revision.
5. Use squash merge into master after explicit merge approval. Preserve links to the archived change and verification report.

Obtain explicit permission for commits, pushes, PR publication and merges. A local commit grants no publication rights. Discovery-only notes have no OpenSpec change ID. Do not invent a change to label them.

## Planned CI coverage

| Trigger | Checks |
|---|---|
| Pull request | Locked install, strict OpenSpec validation, lint, type checks, unit, component, integration, concurrency and API tests, application builds, E2E, security audit, selected visual and accessibility checks |
| Push to master | PR checks plus image builds and the full agreed visual and accessibility suites |
| Release candidate | Master checks plus k6 and local deployment rehearsal with a manual release decision |

Collect test, coverage and traceability reports without secrets. OpenSpec validation checks artifact structure. Verify scenario behavior separately. Do not treat missing tests, cache hits or an empty specification inventory as fresh behavioral evidence.
