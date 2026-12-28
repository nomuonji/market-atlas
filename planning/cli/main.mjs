import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

if (process.argv[2] === '--romance-watch') {
  const run = spawnSync('python3', ['-B', fileURLToPath(new URL('../romance_sources.py', import.meta.url)), 'watch'], {stdio:'inherit'})
  process.exitCode = run.status ?? 3
} else {
const fulfillment = process.argv[2] === '--fulfillment'
if (fulfillment || process.argv[2] === '--cover-decisions') {
  const {readFileSync} = await import('node:fs')
  const rows = JSON.parse(readFileSync(new URL(fulfillment ? '../data/fulfillment.json' : '../data/cover-decisions.json',import.meta.url),'utf8'))
  const norm = s=>s.normalize('NFKC').toLowerCase()
  const terms = process.argv.slice(3).map(norm)
  const items = rows.filter(r=>terms.every(t=>t.startsWith('decision=')
    ? r.decision===t.slice(9)
    : norm([r.name,r.tags,r.observed,r.context,r.implication].join(' ')).includes(t)))
  console.log(JSON.stringify({items,limits:fulfillment ? '海外3社の証言。ShipBobの2件は販売元の取材。費用・利益・売上からの資金充当は不明。implicationは仮説。' : '当人の記述。外注・自作・検討を分離。cost は明示範囲の総額。標本比率を成約率としない。'}))
} else if (process.argv[2] === '--pairs') {
  const {readFileSync} = await import('node:fs')
  const rows = JSON.parse(readFileSync(new URL('../data/buyer-seller.json',import.meta.url),'utf8'))
  const norm = s=>s.normalize('NFKC').toLowerCase()
  const terms = process.argv.slice(3).map(norm)
  const items = rows.filter(r=>terms.every(t=>norm([r.id,r.name,r.tags,r.promise,r.buyer,r.contrast,r.implication].join(' ')).includes(t)))
  console.log(JSON.stringify({items,limits:'同一商品内の別々のレビュー。implication は仮説。客の比率や利益は不明。'}))
} else if (process.argv[2] === '--sellers') {
  const {readFileSync} = await import('node:fs')
  const rows = JSON.parse(readFileSync(new URL('../data/seller-origins.json',import.meta.url),'utf8'))
  const normalize = s=>s.normalize('NFKC').toLowerCase()
  const terms = process.argv.slice(3).map(normalize)
  const items = rows.filter(row=>terms.every(t=>t.startsWith('stage=')
    ? row.stage===t.slice(6)
    : normalize([row.name,row.tags,row.observed,row.channel,row.outcome,row.interpretation].join(' ')).includes(t)))
  console.log(JSON.stringify({items,limits:'取材・自己申告による当時の観測。stageは記録の種類で、利益や再現性の保証ではない。'}))
} else if (process.argv[2] === '--motives') {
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

}
