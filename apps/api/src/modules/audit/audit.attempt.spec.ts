import { expect, test, vi } from 'vitest'
import { actor, change, job, policies } from '../../../test/fixtures/audit'
import { AuditWriter, auditLossCount } from './audit.writer'
import { Denied } from './audit.errors'

function fixture() {
  const query = vi.fn<(sql: string, values?: unknown[]) => Promise<{command:string}>>()
    .mockResolvedValue({ command:'COMMIT' })
  const connect = vi.fn().mockResolvedValue({ query, release: vi.fn() })
  const writer = new AuditWriter({connect}, policies)
  const rows = () => query.mock.calls.filter(([sql]) => sql.startsWith('INSERT')).map(([,v]) => v!)
  return {writer, query, rows}
}

test.each([true,false])('rollback keeps only existing target identities, insert %s', async createsObject => {
  const {writer, rows} = fixture()
  await expect(writer.run(actor,{...change,createsObject},[],async () => {
    throw new Error('Write failed')
  })).rejects.toThrow('Write failed')
  const [success, failure] = rows()
  expect(success[6]).toBe(change.objectId)
  expect(failure[0]).toBe(success[0])
  expect(failure[6]).toBe(createsObject ? undefined : change.objectId)
  expect(failure[7]).toBe('FAILURE')
})

test('standalone attempts only expose approved identity and denial reasons', async () => {
  const {writer, rows} = fixture()
  await writer.recordAttempt(actor,change,'DENIED','ACCESS_DENIED')
  await writer.recordAttempt(actor,change,'DENIED','private')
  await writer.recordAttempt(actor,job,'FAILURE')
  expect(rows().map(v => v.slice(7,9))).toEqual([['DENIED','ACCESS_DENIED'],['DENIED',undefined],['FAILURE',undefined]])
  expect(rows()[0].slice(9).every(v=>v === undefined)).toBe(true)
  await expect(writer.recordAttempt(actor,job,'SUCCESS' as never)).rejects.toThrow()
  await expect(writer.recordAttempt(actor,{action:'unknown'},'FAILURE')).rejects.toThrow()
  await expect(writer.recordAttempt({kind:'CLI', ...{role:'ADMIN'}} as never,job,'DENIED')).rejects.toThrow()
  expect(rows()).toHaveLength(3)
})

test('independent insert failure is bounded to one diagnostic and loss', async () => {
  const {writer, query} = fixture()
  const log = vi.spyOn(console,'error').mockImplementation(()=>{})
  const before = auditLossCount()
  try {
    query.mockRejectedValueOnce(new Error('private'))
    await writer.recordAttempt(actor,job,'FAILURE')
    expect(auditLossCount()).toBe(before+1)
    expect(log.mock.calls).toEqual([['Audit attempt could not be recorded']])
    expect(query).toHaveBeenCalledOnce()
  } finally { log.mockRestore() }
})

test('dynamic plan locks before staging, shares query handle and operation ID', async () => {
  const {writer, query, rows} = fixture()
  let locked: unknown
  await writer.run(actor, change, async tx => {
    locked = tx
    await tx.query('LOCK')
    return [job]
  }, async tx => {
    expect(tx).toBe(locked)
    await tx.query('WORK')
  })
  expect(query.mock.calls.map(([sql])=>sql.split(' ')[0])).toEqual(['BEGIN','LOCK','INSERT','INSERT','WORK','COMMIT'])
  expect(rows()[0][0]).toBe(rows()[1][0])
})

test('denial during planning rolls back and never invokes business work', async () => {
  const {writer, query, rows} = fixture()
  const work = vi.fn()
  await expect(writer.run(actor,change,async () => { throw new Denied('ACCESS_DENIED') },work)).rejects.toThrow(Denied)
  expect(work).not.toHaveBeenCalled()
  expect(query.mock.calls[1][0]).toBe('ROLLBACK')
  expect(rows().map(r=>r[7])).toEqual(['DENIED'])
})

test('invalid primary fails validation before work or audit writes', async () => {
  const {writer,query} = fixture()
  const work = vi.fn()
  for (const primary of [undefined, null, {...change, createsObject:true, objectId:'invalid'}]) {
    await expect(writer.run(actor,primary as never,[],work)).rejects.toThrow('Invalid audit data')
  }
  expect(query).not.toHaveBeenCalled()
  expect(work).not.toHaveBeenCalled()
})
