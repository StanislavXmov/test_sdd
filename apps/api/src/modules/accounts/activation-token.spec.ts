import { test, expect } from 'vitest'
import { email, digest, origin } from './activation-token'

test('normalize only case and surrounding whitespace',()=>{
  expect(email('  Alex.Test+TAG@Example.TEST ')).toBe('alex.test+tag@example.test')
  expect(()=>email('invalid')).toThrow()
})
test('reject origin overrides and noncanonical link secrets',()=>{
  for (const bad of ['', 'http://example.test','https://user@example.test','https://example.test/foo',
    'https://example.test?', 'https://example.test/#','https://example.test/../','https://example.test:99999']) {
    expect(()=>origin(bad)).toThrow()
  }
  expect(origin('https://127.0.0.1:5173/')).toBe('https://127.0.0.1:5173')
  expect(digest('x'.repeat(43))).toBeNull()
})
