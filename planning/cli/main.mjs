import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const run = spawnSync('python3', ['-B', fileURLToPath(new URL(process.env.PLANNING_DB ? '../pool.py' : '../plan.py', import.meta.url))], {stdio:'inherit'})
process.exitCode = run.status ?? 3
