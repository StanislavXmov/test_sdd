import { createHash } from 'node:crypto'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { verify } from '@node-rs/argon2'
import { expect } from 'vitest'

// Keep assertions on booleans. A failing diff must never print rows or credentials.
export async function inspectAccount(pool, link, password) {
  const { rows } = await pool.query(`
    SELECT a.id, a.first_name, a.last_name, a.email, a.role, a.status, a.version, a.password_hash, a.activated_at,
           t.id AS token_id, t.token_digest, t.expires_at, t.used_at,
           t.used_at = a.activated_at AS same_instant,
           t.expires_at = t.issued_at + interval '24 hours' AS lifetime
    FROM rooms.accounts a
    JOIN rooms.admin_bootstrap b ON b.account_id = a.id
    JOIN rooms.account_tokens t ON t.account_id = a.id
    WHERE t.purpose = 'ACTIVATION' AND t.revoked_at IS NULL`)
  expect(rows.length).toBe(1)
  const [row] = rows
  const raw = new URL(link).hash.slice('#token='.length)
  const digest = createHash('sha256').update(Buffer.from(raw, 'base64url')).digest()
  expect(row.token_digest.equals(digest)).toBe(true)
  expect(row.first_name === 'SyntheticFirst' && row.last_name === 'SyntheticLast').toBe(true)
  expect(row.lifetime && row.email === 'alex@example.test' && row.role === 'ADMIN').toBe(true)
  if (typeof password === 'undefined') {
    expect(row.version === 1 && row.status === 'PENDING_ACTIVATION').toBe(true)
    expect(row.activated_at === null && row.used_at === null && row.password_hash === null).toBe(true)
  } else {
    expect(row.version === 2 && row.status === 'ACTIVE' && row.same_instant === true).toBe(true)
    expect(row.password_hash?.startsWith('$argon2id$')).toBe(true)
    expect(await verify(row.password_hash, password)).toBe(true)
  }
  return row
}

export async function inspectAudit(pool, account, replayed) {
  const { rows } = await pool.query('TABLE rooms.audit_events')
  const pending = { status: 'PENDING_ACTIVATION' }
  const expected = [
    ['ADMIN_BOOTSTRAP_CREATED', 'CLI', 'account', account.id, null, { ...pending, role: 'ADMIN' }],
    ['ACTIVATION_TOKEN_ISSUED', 'CLI', 'activation_token', account.token_id, null, null],
  ]
  if (account.activated_at) expected.push(
    ['ACCOUNT_ACTIVATED', 'ANONYMOUS', 'account', account.id, pending, { status: 'ACTIVE' }],
    ['ACTIVATION_TOKEN_CONSUMED', 'ANONYMOUS', 'activation_token', account.token_id, null, null],
  )
  if (replayed) expected.push(
    ['ACTIVATION_TOKEN_VALIDATION', 'ANONYMOUS', 'activation_token', account.token_id, null, null],
  )
  expect(rows.length).toBe(expected.length)
  const operations = expected.map(([action, actor, type, id, before, after]) => {
    const row = rows.find(event => event.action === action)
    expect(Boolean(row), action).toBe(true)
    expect(row.actor_kind === actor && row.object_type === type && row.object_id === id, action).toBe(true)
    expect(row.outcome === (action === 'ACTIVATION_TOKEN_VALIDATION' ? 'DENIED' : 'SUCCESS'), action).toBe(true)
    expect(isDeepStrictEqual(row.before_values, before) && isDeepStrictEqual(row.after_values, after), action).toBe(true)
    expect([row.user_id, row.actor_role, row.reason_code, row.explanation, row.internal_comment,
      row.generated_text].every(value => value === null), action).toBe(true)
    return row.operation_id
  })
  expect(operations[0] === operations[1]).toBe(true)
  if (account.activated_at) expect(operations[2] === operations[3]).toBe(true)
  expect(new Set(operations).size).toBe(Math.ceil(expected.length / 2))
}

// Inspect metadata only. Never open, print or remove existing user reports.
export function artifactSnapshot() {
  const files = new Map()
  const options = { recursive: true, withFileTypes: true }
  const entries = [
    ...(existsSync('test-results') ? readdirSync('test-results', options) : []),
    ...(existsSync('playwright-report') ? readdirSync('playwright-report', options) : []),
    ...(existsSync('coverage') ? readdirSync('coverage', options) : []),
  ]
  for (const file of entries) {
    if (!file.isFile()) continue
    const path = join(file.parentPath, file.name)
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- regular files enumerated in fixed report directories
    const { size, mtimeMs } = statSync(path)
    files.set(path, [size, mtimeMs])
  }
  if (existsSync('debug.log')) files.set('debug.log', statSync('debug.log').mtimeMs)
  return files
}
