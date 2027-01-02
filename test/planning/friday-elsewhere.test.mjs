import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const study=JSON.parse(readFileSync('planning/data/friday-elsewhere-study.json','utf8'))
const svg=readFileSync('planning/artifacts/friday-elsewhere.svg','utf8')
function local(instant,timeZone){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(instant))
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]))
 return [p.year,p.month,p.day,p.hour,p.minute].join('-')
}
test('the same instant crosses the calendar day, and the reply misses the fictional Tokyo expectation',()=>{
 assert.equal(local(study.instants.sent,'Asia/Tokyo'),'2027-01-08-09-00')
 assert.equal(local(study.instants.sent,'America/New_York'),'2027-01-07-19-00')
 assert.equal(local(study.instants.expected,'Asia/Tokyo'),'2027-01-08-17-00')
 assert.equal(local(study.instants.reply,'America/New_York'),'2027-01-08-09-00')
 assert.equal(local(study.instants.reply,'Asia/Tokyo'),'2027-01-09-23-00')
 assert.ok(Date.parse(study.instants.reply)>Date.parse(study.instants.expected))
})
test('storyboard exposes the dates, assumptions and unmeasured outcome',()=>{
 for(const text of ['金曜 09:00','木曜 19:00','金曜 17:00','土曜 23:00','視聴効果は未測定'])assert.ok(svg.includes(text),text)
 assert.equal(study.status,'storyboard')
 assert.equal(study.videoStatus,'unproduced')
 assert.deepEqual(study.baseline.frames.map(x=>x.seconds),study.frames.map(x=>x.seconds))
 assert.ok(svg.includes('by Friday.') && svg.includes('17:00 JST'))
 assert.equal(study.reference.basis,'reported')
 assert.equal(study.frames.length,4)
 assert.ok(study.test.includes('分母')&&study.counter.includes('架空'))
})
