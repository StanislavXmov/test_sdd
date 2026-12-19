import { createInterface } from 'node:readline/promises'
import { createCli } from './cli.module'
import { BootstrapAdminService } from '@modules/accounts'
import { administer } from './terminal'

async function run() {
  const { stdin:input, stdout:output, stderr } = process
  if (!(input.isTTY && output.isTTY && stderr.isTTY) || process.argv.length !== 3) {
    stderr.write('A trusted interactive terminal and a single command are required.\n')
    return 1
  }
  const context = await createCli()
  try {
    const reader = createInterface({input,output})
    try {
      return await administer(process.argv[2],{
        interactive:true, ask:prompt=>reader.question(prompt),write:line=>output.write(line+'\n'),
      },context.get(BootstrapAdminService))
    } finally { reader.close() }
  } finally { await context.close() }
}

run().then(code=>{process.exitCode=code}).catch(()=>{
  console.error('CLI unavailable. Check server configuration and account state.')
  process.exitCode=1
})
