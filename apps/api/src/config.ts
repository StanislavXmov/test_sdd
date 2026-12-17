import { z } from 'zod'

export function databaseUrl() {
  const result = z.url({ protocol: /^postgres(ql)?$/ }).refine(value => {
    const url = new URL(value)
    return Boolean(url.hostname && url.pathname.length > 1 && url.password !== 'REPLACE_ME')
  }).safeParse(process.env.DATABASE_URL)
  if (!result.success) throw new Error('Invalid DATABASE_URL')
  return result.data
}
