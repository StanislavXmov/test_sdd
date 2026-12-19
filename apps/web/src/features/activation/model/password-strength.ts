// Advisory only. The server checks link eligibility before applying password policy.
export function passwordStrength(value: string) {
  const length = Array.from(value).length
  const distinct = new Set(value).size
  if (length < 15 || distinct < 5) return 'низкая'
  return length >= 22 && distinct >= 10 ? 'высокая' : 'средняя'
}
