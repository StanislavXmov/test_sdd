import { expect,test,vi } from 'vitest'
import type { BootstrapAdminService } from '@modules/accounts'
import { administer } from './terminal'

test('redirected or cancelled prompts never call creation',async()=>{
  const create = vi.fn()
  const io = {interactive:false,ask:vi.fn(async()=>''),write:vi.fn()}
  const service = {create} as unknown as BootstrapAdminService
  expect(await administer('create',io,service)).toBe(1)
  expect(io.ask).not.toHaveBeenCalled()
  io.interactive=true
  expect(await administer('create',io,service)).toBe(1)
  expect(create).not.toHaveBeenCalled()
})

test.each(['commit','output'])('uncertain %s does not replay a link',async phase=>{
  const create = vi.fn(async()=>{
    if(phase==='commit') throw new Error('marker')
    return {url:'marker',expires:new Date()}
  })
  const io = {interactive:true,ask:async()=>'yes',write:vi.fn((line:string)=>{
    if(line==='marker') throw new Error('write')
  })}
  expect(await administer('create',io,{create} as unknown as BootstrapAdminService)).toBe(1)
  expect(create).toHaveBeenCalledOnce()
  expect(io.write.mock.calls.filter(([s])=>s.includes('marker'))).toHaveLength(phase==='commit'?0:1)
  expect(io.write).toHaveBeenLastCalledWith(expect.stringContaining('uncertain'))
})
