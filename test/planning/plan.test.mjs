import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const q={schema:1,mode:'create',goal:'嫉妬'}
function call(input,db='',code=0){
  const env={...process.env,PLANNING_WRITE:'1',PLANNING_DB:db}
  delete env.PLANNING_SNAPSHOT
  const r=spawnSync(process.execPath,['planning/cli/main.mjs'],{input:JSON.stringify(input),env,encoding:'utf8'})
  assert.equal(r.status,code,r.stderr+r.stdout)
  return JSON.parse(r.stdout)
}
function pool(t){
  const dir=mkdtempSync(join(tmpdir(),'market-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return join(dir,'pool.db')
}
test('reverse lookup and falsifiable fictional scene',()=>{
  const r=call({...q,goal:'rank1'})
  assert.equal(r.status,'partial')
  assert.equal(r.items[0].market,'people-ig')
  assert.ok(r.items[0].counter && r.items[0].probe)
  assert.equal(call({...q,exclude:['rank2']}).status,'empty')
  call({...q,mode:'review'},'',2)
})
test('cursor conflict, restart, feedback and restore',t=>{
  const db=pool(t)
  call({op:'seed',base:0},db)
  const f={topic:'嫉妬',revision:2,cursor:'page2',next_question:'年齢',next_source:'別資料'}
  call({op:'append',base:1,frontier:[f]},db)
  call({op:'append',base:1},db,2)
  assert.equal(call({...q,mode:'research'},db).resume[0].cursor,'page2')
  const entry={output:'script',version:'1',market:'people-ig',pair:'rank',verdict:'reject',reason:'説明過多',views:0}
  call({op:'feedback',base:2,entry},db)
  const h=call(q,db).items[0].history[0]
  assert.equal(h.reason,'説明過多')
  assert.ok(!('views' in h))
  call({op:'restore',base:3,version:1},db)
  assert.deepEqual(call(q,db).items[0].history,[])
})
test('restricted evidence, receipt and payment checks',t=>{
  const db=pool(t)
  const records=['atlas','buzz','pool'].map((owner,i)=>({id:'r'+i,owner,rev:'1',family:owner,at:'2026-01-01',locator:'p1',rights:'internal',note:'例',basis:'observed'}))
  const pairs=[{id:'p',a:'r1',b:'r2',difference:'順番',limits:'広告不明'}]
  const links=[{market:'r0',pair:'p',tags:['嫉妬'],scene:'食卓',hypothesis:'競争',alternative:'習慣',counter:'一人でも同じ',probe:'人数',decision:'順序',hook:'一人分'}]
  const put=base=>({op:'replace',base,snapshot:{records,pairs,links}})
  call(put(0),db)
  assert.equal(call(q,db).status,'partial')
  records[1].receipt='proof'
  call(put(1),db)
  assert.equal(call(q,db).status,'complete')
  records[1].rights='blocked'
  call(put(2),db)
  assert.equal(call(q,db).status,'empty')
  records[2].metric='revenue'
  call(put(3),db,2)
  assert.equal(call(q,db).version,3)
})
test('acquisition retrieves references without a matching market, flags weak drafts',t=>{
  const db=pool(t)
  const req={...q,goal:'婚活の集客動画',draft:{opening:'婚活市場を解説します'}}
  const r=call(req,db)
  assert.equal(r.marketStatus,'empty')
  assert.equal(r.creative[0].id,'sketches')
  assert.equal(r.audit.status,'revise')
  assert.ok(r.audit.missing.includes('payoff'))
  assert.equal(call({...q,goal:'司法書士の動画'}).creative[0].id,'number')
  const alt=call({...req,exclude:['sketches']})
  assert.ok(alt.creative.every(c=>c.fit==='analogy'))
  assert.equal(call({...q,goal:'キーボード',purpose:'acquisition'}).creative[0].id,'detour')
})
test('new research surfaces across sessions without a market link, no zero or hidden ratios',t=>{
  const db=pool(t)
  const req={...q,goal:'文具の集客動画',limit:1}
  const records=['clip','ordinary'].map((id,i)=>({id,owner:'buzz',receipt:'record',rev:'1',family:id,at:'2026-01-01',locator:id,rights:'internal',note:'試験',basis:'observed',metric:'views',value:i?10:100,unit:'views',window:'24h',creator:'author',platform:'video',format:'short'}))
  records[0].creative={title:'試験',opening:'筆箱を振る',payoff:'中身を開ける',move:'音で予想',tags:['文具'],control:'ordinary',limits:'告知差不明'}
  call({op:'append',base:0,records},db)
  const read=()=>call(req,db).creative[0]
  assert.equal(read().ratio,10)
  assert.equal(read().id,'clip')
  assert.ok(!('ratio' in call({...req,exclude:['ordinary']},db).creative[0]))
  const replace=base=>call({op:'replace',base,snapshot:{records,links:[],pairs:[]}},db)
  records[1].value=0
  replace(1)
  assert.ok(!('ratio' in read()))
  records[1].rights='blocked'
  replace(2)
  assert.ok(!('control' in read()))
  records[0].receipt=''
  replace(3)
  assert.notEqual(read().id,'clip')
})
test('paired rates retain sample sizes and reject mixed evidence bases',t=>{
  const db=pool(t)
  const records=['clip','ordinary'].map((id,i)=>({id,owner:'buzz',receipt:'record',rev:'1',family:id,at:'2026-01-01',locator:id,rights:'internal',note:'比較資料',basis:'reported',metric:'save-rate',value:i?25:50,unit:'%',denominator:i?400:4,window:'24h',creator:'author',platform:'video',format:'short'}))
  records[0].creative={title:'試験',opening:'筆箱を振る',payoff:'中身を開ける',move:'音で予想',tags:['文具'],control:'ordinary',limits:'広告差不明'}
  call({op:'append',base:0,records},db)
  const req={...q,goal:'文具の集客動画',limit:1}
  const read=()=>call(req,db).creative[0]
  assert.equal(read().ratio,2)
  assert.equal(read().denominator,4)
  assert.equal(read().controlDenominator,400)
  assert.equal(read().sourceBasis,'reported')
  assert.equal(read().controlBasis,'reported')
  records[1].basis='observed'
  call({op:'replace',base:1,snapshot:{records,links:[],pairs:[]}},db)
  assert.equal(read().comparison,'unverified')
  assert.ok(!('ratio' in read()))
})
test('project decisions persist, do not spill over and can be reset',t=>{
  const db=pool(t)
  const req={...q,goal:'権威の動画',project:'series',limit:1}
  const read=(project='series')=>call({...req,project},db).creative[0].id
  const mark=(base,verdict)=>call({op:'decision',base,verdict,case:'girl',project:'series',output:'v1',reason:'既視感'},db)
  assert.equal(read(),'girl')
  mark(0,'used')
  assert.notEqual(read(),'girl')
  mark(1,'reject')
  assert.ok(!call({...req,limit:20},db).creative.some(c=>c.id==='girl'))
  assert.equal(read('other'),'girl')
  assert.equal(call({...req,mode:'review',originalRef:'v1'},db).creative[0].decision.reason,'既視感')
  mark(2,'reset')
  assert.equal(read(),'girl')
})
test('sync replaces private feed, enforces receipts, paging and comparison visibility',t=>{
  const db=pool(t)
  const post={platformPostId:'a',url:'example/a',text:'職場',fetchedAt:'2026-01-01',receiptId:'ok'}
  const row={title:'A',id:'a',backers:5,goal_usd_approx:20,pledged_usd_approx:10,deadline:'2026-01-01',state:'failed',matched_control_id:'b'}
  const batch={path:'example',rev:'v1',rows:[row,{...row,id:'b',state:'successful',pledged_usd_approx:30}]}
  const sync={op:'sync',base:0,checkedAt:'2026-01-02',batches:[batch],posts:[post,{...post,platformPostId:'b',receiptId:''},{...post,platformPostId:'c',text:'別件'}]}
  assert.equal(call(sync,db).imported,4)
  const read=extra=>call({...q,goal:'職場の動画',...extra},db).signals
  assert.equal(read()[0].id,'post/a')
  assert.equal(read({signalPage:1})[0].id,'post/c')
  assert.equal(read().length,2)
  assert.equal(read({exclude:['ip/b']}).length,1)
  call({...sync,base:1,batches:[batch,batch]},db,2)
  assert.equal(read().length,2)
  call({...sync,base:1,batches:[],posts:[]},db)
  assert.deepEqual(read(),[])
})
test('behavior scenes separate observed tradeoffs from fictional choices',()=>{
  const req={...q,goal:'同僚の給料についての動画',limit:1}
  const [b]=call(req).behavior
  assert.equal(b.id,'relative-pay')
  assert.equal(b.sceneBasis,'fiction')
  assert.notEqual(call({...req,exclude:[b.id]}).behavior[0].id,b.id)
})
test('connector bridge refuses partial and mixed-revision snapshots',()=>{
 const r=spawnSync('python3',['-B','-c',`
from planning.bridge import refresh
p='batch/observations.jsonl'
for scenario in ('ok','size','revision','receipt'):
    sent=[]
    calls=[]
    def call(name,**kw):
        if name=='hf_repo_list_files':
            calls.append(name)
            return dict(items=[dict(path=p,uri='example',oid=str(len(calls)) if scenario=='revision' else 'r',size=7 if scenario=='size' else 3)])
        if name=='hf_repo_read_text':
            return dict(content='{',nextOffset=1) if not kw['offset'] else dict(content='}\\n')
        return dict(items=[dict(receiptId='' if scenario=='receipt' else 'a')])
    try: refresh(call,sent.append,'repo',1,{p:1})
    except ValueError: pass
    assert len(sent)==int(scenario=='ok')
`],{encoding:'utf8'})
 assert.equal(r.status,0,r.stderr)
})
test('media index separates sound uses, video views and observed creative references',t=>{
 const db=pool(t)
 const rows=[['sound','123','20','5K','2x'],['long','abcdefghijk',10,3,220],['sound','456','2','4K','3x']]
 const sync={op:'media',base:0,rows,at:'2026-12-19'}
 call(sync,db)
 const query={...q,goal:'音源',mediaKind:'sound'}
 const first=call(query,db).media[0]
 assert.equal(first.metrics.videosPerDay,'20')
 assert.equal(first.basis,'metadata')
 assert.equal(call({...query,mediaPage:1},db).media[0].id,'sound/456')
 call({...sync,base:1,rows:[...rows,rows[0]]},db,2)
 call({op:'sync',base:1,batches:[],posts:[]},db)
 assert.equal(call(query,db).media[0].id,first.id)
 assert.equal(call({...q,goal:'ライブ配信'}).media[0].kind,'live')
})
test('Japan-first briefs resolve actual Atlas rows and separate reported results from fiction',()=>{
 for(const [goal,key] of [['婚活','cafe'],['退職','kind'],['HHKB','keys'],['英会話','voice'],['司法書士','loop'],['推し活','name'],['土産','nori']]){
  const req={...q,market:'JP',goal}
  const r=call(req)
  assert.equal(r.primary,'jp/'+key)
  const item=r.japan[0]
  assert.ok(item.atlas.row.id && item.atlas.source.url && item.atlas.release)
  assert.equal(item.trial.basis,'fiction')
  assert.notEqual(call({...req,exclude:[item.atlas.row.id]}).primary,r.primary)
 }
 assert.equal(call({...q,market:'JP',goal:'未収録の話題'}).primary,null)
})
test('JP filters intersect, unknown reach stays null and trial results are scoped',t=>{
 const db=pool(t)
 const req={...q,goal:'候補',project:'lesson',jpFilter:{kpi:'再視聴',method:'反復'}}
 const first=call(req,db).japan
 assert.deepEqual(first.map(x=>x.id),['jp/voice','jp/loop'])
 assert.equal(first[0].evidence.value,null)
 assert.equal(first[1].evidence.metric,'sound_video_views')
 assert.equal(call({...req,jpFilter:{status:'reported',format:'参加音源'}},db).primary,null)
 const event={op:'measurement',base:0,trial:first[0].trial.id,project:'lesson',output:'film-v1',variant:'A',metric:'再視聴',events:6,exposures:20,window:'24h',source:'fixture',at:'2026-12-19'}
 call({...event,exposures:0},db,2)
 call({...event,metric:'保存'},db,2)
 call(event,db)
 call({...event,base:1},db,2)
 const r=call(req,db).japan
 assert.equal(r[0].measurements[0].events,6)
 assert.equal(r[0].evidence.value,null)
 assert.deepEqual(r[1].measurements,[])
 assert.deepEqual(call({...req,project:'other'},db).japan[0].measurements,[])
})
test('private adaptations resolve by native ID, preserve uncertainty and reject broken joins',t=>{
 const db=pool(t)
 const rows=[['instagram','reel/mock','2K','2x','1K','披露宴'],['sound','13','42','9K','1x']]
 const research={schema:1,ideas:[['mock','cafe','視線','結婚式の視線']],checks:[],sounds:['13']}
 const input={op:'media',base:0,rows,at:'2026-12-19',research}
 call({...input,research:{...research,sounds:[]}},db,2)
 call({...input,research:{...research,sounds:['mock']}},db,2)
 call(input,db)
 const req={...q,market:'JP',goal:'婚活'}
 const r=call(req,db)
 assert.equal(r.adaptations[0].reference.adaptation.basis,'fiction')
 assert.equal(r.adaptations[0].atlas.row.id,'nfs17-online-meeting')
 assert.equal(r.media.find(x=>x.kind==='sound').stage,'pending')
 assert.deepEqual(call({...req,exclude:['jp/cafe']},db).adaptations,[])
 assert.deepEqual(call({...req,exclude:['instagram/reel/mock']},db).adaptations,[])
})
test('segment reviews validate time and survive same-reference refresh',t=>{
 const db=pool(t)
 const seed={op:'media',base:0,rows:[['short','abcdefghijk',100,5,10]],at:'2026-12-19'}
 call(seed,db)
 const req={...q,mediaKind:'short'}
 const {id,url}=call(req,db).media[0]
 const event={op:'mediaReview',id,url,base:1,modality:'visual',receipt:'fixture',at:'2026-12-19',startMs:0,endMs:1200,observed:'ベルが映る',alternative:'背景の可能性'}
 call({...event,endMs:11000},db,2)
 call({...event,url:'wrong'},db,2)
 call(event,db)
 call({...seed,base:2},db)
 const item=call(req,db).media[0]
 assert.equal(item.stage,'segment_reviewed')
 assert.equal(item.reviews.length,1)
 assert.equal(item.basis,'metadata')
})
test('different situations in the same market change the decision and follow-through',()=>{
 const run=goal=>call({...q,market:'JP',goal,limit:1}).decisions[0]
 for (const [topic,a,b] of [['会社','退職','昇給'],['婚活','初対面','断る'],['司法書士','合格発表','記述式']]){
   const x=run(topic+a), y=run(topic+b)
   for(const k of ['opening','ask','reveal','next','metric']) assert.notEqual(x[k],y[k])
   assert.equal(y.variants[0].beats[1],y.variants[1].beats[2])
   assert.deepEqual(call({...q,market:'JP',goal:topic+a,exclude:[x.id]}).decisions,[])
 }
 assert.equal(run('会社の昇給').id,'decision/pay')
})
test('a follow-through measure belongs to the exact experiment',t=>{
 const db=pool(t)
 const req={...q,market:'JP',goal:'司法書士の記述式',project:'study'}
 const e={op:'measurement',base:0,project:'study',trial:'decision/copy',output:'v1',variant:'blind',metric:'次問回答率',events:2,exposures:10,window:'24h',source:'fixture',at:'2026-12-19'}
 call({...e,metric:'再生数'},db,2)
 call(e,db)
 assert.equal(call(req,db).decisions[0].measurements[0].events,2)
 assert.deepEqual(call({...req,goal:'司法書士の合格発表'},db).decisions[0].measurements,[])
})
