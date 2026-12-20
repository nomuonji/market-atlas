import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

if (process.argv[2] === '--edge') {
  const {default: evaluate} = await import('../edge.cjs')
  try {
    const {readFileSync} = await import('node:fs')
    console.log(JSON.stringify(evaluate(JSON.parse(readFileSync(0,'utf8')))))
  } catch {
    console.log('{"status":"invalid"}')
    process.exitCode = 2
  }
} else {
const run = spawnSync('python3', ['-B', fileURLToPath(new URL(process.env.PLANNING_DB ? '../pool.py' : '../plan.py', import.meta.url))], {stdio:'inherit'})
process.exitCode = run.status ?? 3
}
