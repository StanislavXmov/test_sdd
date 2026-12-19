import { expect, test } from 'vitest'
import { createRequire } from 'node:module'

const api = createRequire(import.meta.url)('@rooms/contracts')

test('activation shapes keep policy separate and exclude extra fields', () => {
  const request = { token:'synthetic', password:'short' }
  expect(api.SetPassword.parse(request)).toEqual(request)
  expect(api.SetPassword.safeParse({token:0,password:123}).success).toBe(false)
  expect(api.CheckLink.safeParse(request).success).toBe(false)
  expect(api.SetPassword.safeParse({...request, role:'ADMIN'}).success).toBe(false)
  expect(api.CsrfProof.safeParse({csrfToken:''}).success).toBe(false)
  expect(api.ValidLink.safeParse({valid:true, email:'alex@example.test'}).success).toBe(false)
  expect(api.ValidLink.parse({valid:true})).toEqual({valid:true})
})

test('D3 status codes, safe error schemas, empty success and retry seconds', () => {
  const paths = api.document.paths
  const get = paths['/api/security/csrf'].get.responses
  const check = paths['/api/accounts/activation/validate'].post.responses
  const set = paths['/api/accounts/activate'].post.responses
  expect(Object.keys(get)).toEqual(['200','500','503'])
  expect(Object.keys(check)).toEqual(['200','400','403','429','500','503'])
  expect(Object.keys(set)).toEqual(['204','400','403','422','429','500','503'])
  expect(set[204]).not.toHaveProperty('content')
  expect(set[429].headers['Retry-After'].required).toBe(true)
  expect(api.RetryAfter.parse('60')).toBe('60')
  for (const bad of ['0','-1','1.5']) expect(api.RetryAfter.safeParse(bad).success).toBe(false)
  for (const [status, codes] of Object.entries({
    400:['INVALID_REQUEST','INVALID_ACTIVATION_TOKEN'],403:['ORIGIN_REJECTED','CSRF_INVALID'],
    422:['PASSWORD_TOO_SHORT','PASSWORD_TOO_LONG','PASSWORD_BLOCKED'],429:['RATE_LIMIT_EXCEEDED'],
    500:['INTERNAL_ERROR'],503:['SERVICE_UNAVAILABLE'],
  })) {
    const name = Reflect.get(set,status).content['application/json'].schema.$ref.split('/').pop()
    for (const code of codes) {
      expect(Reflect.get(api,name).parse({code})).toEqual({code})
      expect(api.ActivationError.safeParse({code,stack:'private'}).success).toBe(false)
    }
  }
  expect(api.ActivationError.safeParse({code:'OTHER'}).success).toBe(false)
})
