import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../../planning/artifacts/letter-after-close.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
const core=script?.split('// BEGIN AUDIO CORE')[1]?.split('// END AUDIO CORE')[0];
assert.ok(core,'audio core must be present');
const api=vm.runInNewContext(core+';({SAMPLE_RATE,sequences,renderWave,encodeWav})');
const bytes=(buffer,start,length)=>String.fromCharCode(...new Uint8Array(buffer,start,length));

test('audio exports valid mono PCM with distinct, bounded recordings',()=>{
  const a=api.renderWave(api.sequences.A),b=api.renderWave(api.sequences.B);
  assert.equal(a.length,Math.round(api.SAMPLE_RATE*3.1));
  assert.equal(a.length,b.length);
  assert.ok(a.some((v,i)=>Math.abs(v-b[i])>0.01),'recordings must differ');
  for(const wave of [a,b]){
    assert.ok(wave.some(v=>Math.abs(v)>0.1),'audible signal required');
    assert.ok(wave.every(v=>Number.isFinite(v)&&Math.abs(v)<=0.781),'no clipping');
    const wav=api.encodeWav(wave),view=new DataView(wav);
    assert.equal(bytes(wav,0,4),'RIFF');assert.equal(bytes(wav,8,4),'WAVE');
    assert.equal(bytes(wav,36,4),'data');assert.equal(view.getUint16(20,true),1);
    assert.equal(view.getUint16(22,true),1);assert.equal(view.getUint16(34,true),16);
    assert.equal(view.getUint32(24,true),api.SAMPLE_RATE);
    assert.equal(view.getUint32(40,true),wave.length*2);
    assert.equal(view.getUint32(4,true),wav.byteLength-8);
  }
  assert.throws(()=>api.renderWave(['unknown']),/Unknown cue/);
});

function mount(search){
  const all=[],nodes=new Map(),events={},urls=[],revoked=[];
  class Element{
    constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.attributes={};this.textContent='';this.paused=false;all.push(this)}
    append(node){this.children.push(node)}
    setAttribute(k,v){this.attributes[k]=v}
    addEventListener(k,fn){this.handlers[k]=fn}
    pause(){this.paused=true}
  }
  const document={createElement:t=>new Element(t),getElementById:id=>{
    if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id)
  },querySelectorAll:t=>all.filter(e=>e.tag===t)};
  class TestURL{static createObjectURL(blob){assert.equal(blob.type,'audio/wav');const u='blob:'+urls.length;urls.push(u);return u}
    static revokeObjectURL(u){revoked.push(u)}}
  const context={document,location:{search},URL:TestURL,URLSearchParams,Blob,
    window:{addEventListener:(k,fn)=>events[k]=fn}};
  new vm.Script(script).runInNewContext(context);
  return {all,nodes,events,urls,revoked};
}
test('audio mode plays one record at a time, reveals answers and releases URLs',()=>{
  const m=mount(''),audios=m.all.filter(e=>e.tag==='audio');
  assert.equal(audios.length,2);assert.ok(audios.every(a=>a.controls&&a.attributes['aria-label']));
  audios[1].handlers.play();assert.equal(audios[0].paused,true);
  m.nodes.get('answer-b').onclick();assert.match(m.nodes.get('result').textContent,/もう一度/);
  m.nodes.get('answer-a').onclick();assert.match(m.nodes.get('result').textContent,/正解/);
  assert.match(m.nodes.get('transcript').textContent,/紙が滑る音/);
  m.events.pagehide({persisted:true});assert.deepEqual(m.revoked,[]);
  m.events.pagehide({persisted:false});assert.deepEqual(m.revoked,m.urls);
});
test('text baseline provides the same evidence without audio controls',()=>{
  const m=mount('?mode=text');
  assert.equal(m.all.filter(e=>e.tag==='audio').length,0);
  assert.equal(m.urls.length,0);
  const cards=m.nodes.get('records').children;
  assert.match(cards[0].children[1].textContent,/紙が滑る音 → 通知のベル → 施錠の金属音/);
  assert.match(cards[1].children[1].textContent,/施錠の金属音 → 紙が滑る音 → 通知のベル/);
});

test('swapping records preserves the answer in both presentation modes',()=>{
  const m=mount('?mode=text&order=ba'),cards=m.nodes.get('records').children;
  assert.match(cards[0].children[1].textContent,/施錠の金属音 → 紙が滑る音/);
  m.nodes.get('answer-a').onclick();assert.match(m.nodes.get('result').textContent,/もう一度/);
  m.nodes.get('answer-b').onclick();assert.match(m.nodes.get('result').textContent,/正解/);
  const audio=mount('?order=ba');audio.nodes.get('answer-b').onclick();
  assert.match(audio.nodes.get('result').textContent,/正解/);
});
