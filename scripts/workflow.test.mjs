import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { test, expect } from 'vitest'

test('CI policy requires all gates and propagates scanner failures', () => {
  const workflow = parse(readFileSync('.github/workflows/verify.yml', 'utf8'))
  expect(workflow.on).toEqual({ pull_request: null, push: { branches: ['master'] } })
  expect(workflow.permissions).toEqual({ contents: 'read' })
  const job = workflow.jobs.verify
  expect(job['continue-on-error']).toBeUndefined()
  for (const run of [
    'pnpm install --frozen-lockfile',
    'openspec validate --all --strict',
    'docker run --rm -v "$PWD:/repo:ro" zricethezav/gitleaks:v8.24.2 git /repo --redact',
    'pnpm audit --audit-level high',
    'pnpm verify',
  ]) expect(job.steps).toContainEqual({ run })
})
