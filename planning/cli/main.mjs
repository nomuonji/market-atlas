import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

if (process.argv[2] === '--motives') {
  const {readFileSync} = await import('node:fs')
  const rows = JSON.parse(readFileSync(new URL('../data/purchase-motives.json', import.meta.url),'utf8'))
  const terms = process.argv.slice(3).map(t=>t.normalize('NFKC'))
  const items = rows.filter(({name,tags,observed,interpretation})=>
    terms.every(term=>[name,tags,observed,interpretation].join(' ').normalize('NFKC').includes(term)))
  console.log(JSON.stringify({items,limits:'商品別販売実績。個別の動機の人数・売上額・利益ではない。'}))
} else if (['--edge','--invent'].includes(process.argv[2])) {
  const {default: evaluate} = await import(process.argv[2] === '--invent' ? '../invent.cjs' : '../edge.cjs')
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
