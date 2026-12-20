import { BootstrapAdminService } from '@modules/accounts'
import { Denied } from '@modules/audit'

type Terminal = {
  interactive:boolean
  ask:(prompt:string)=>Promise<string>
  write:(line:string)=>void
}

export async function administer(command:string, io:Terminal, service:BootstrapAdminService) {
  if (!io.interactive || !['create','reissue','correct-email'].includes(command)) return 1
  io.write('Use a trusted terminal without session recording.')
  const confirm = async (label:string) => /^y(es)?$/i.test((await io.ask(label+' [y/N] ')).trim())
  try {
    let result
    if (command === 'create') {
      const first = await io.ask('First name: ')
      const last = await io.ask('Last name: ')
      const address = await io.ask('Email: ')
      if (!await confirm('Create administrator?')) return 1
      result = await service.create(first,last,address)
    } else {
      const correction = command === 'correct-email'
      const target = await service.prepare(await io.ask('Current administrator email: '),correction)
      const next = correction ? await io.ask('New email: ') : undefined
      io.write('The previous activation link will be invalidated.')
      if (!await confirm(correction ? 'Correct email?' : 'Reissue activation link?')) return 1
      result = await service.maintain(target,next)
    }
    if ('url' in result) {
      io.write('Deliver once through a trusted channel. Expires '+result.expires.toISOString())
      io.write(result.url)
    } else {
      io.write('Email corrected. Run pnpm admin:reissue with the new email after '+result.wait+' seconds.')
    }
    return 0
  } catch (error) {
    if (error instanceof Denied) {
      const seconds = /^WAIT_(\d+)$/.exec(error.code ?? '')?.[1]
      io.write(seconds ? 'Retry after '+seconds+' seconds.' : 'Operation denied. Check input and account state.')
    } else {
      io.write('Outcome uncertain. Check account state before explicit reissue.')
    }
    return 1
  }
}
