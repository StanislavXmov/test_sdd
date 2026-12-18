import { z } from 'zod'

export function databaseUrl(setting: 'DATABASE_URL' | 'MIGRATION_DATABASE_URL' = 'DATABASE_URL') {
  const result = z.url({ protocol: /^postgres(ql)?$/ }).refine(value => {
    const url = new URL(value)
    const runtime = url.username === 'rooms_runtime'
    return Boolean(url.hostname && url.pathname.length > 1 && url.username && url.password &&
      url.password !== 'REPLACE_ME' && !url.search && !url.hash &&
      runtime === (setting === 'DATABASE_URL'))
  }).safeParse(setting === 'DATABASE_URL' ? process.env.DATABASE_URL : process.env.MIGRATION_DATABASE_URL)
  if (!result.success) throw new Error('Invalid ' + setting)
  return result.data
}
