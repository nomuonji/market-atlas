const test=require('node:test');
const assert=require('node:assert/strict');
const evaluate=require('../planning/edge.cjs');
const base={
 modelId:'example',planId:'example',buyer:'buyer',hook:'hook',cta:'cta',
 offer:'offer',edge:'edge',channel:'channel',period:'2027-01',currency:'JPY',
 route:'direct',reached:10,reachSource:'report',advantageEvidence:'comparison',
 reward:100,fees:10,cost:0,acquisition:5,minutes:0,hourly:0,basis:'scenario',
 sources:[
  {url:'https://example.org/sale',date:'2027-01-03',fact:'synthetic sale',kind:'sale',count:1,sameNeed:true,role:'competitor'},
  {url:'https://example.org/other',date:'2027-01-03',fact:'synthetic alternative',kind:'listing',role:'alternative'}
 ]
};
const distribution={operator:'channel owner',payer:'buyer',beneficiary:'publisher',
 costBearer:'publisher',permissionSource:'terms',attributionSource:'contract',
 permissionConfirmed:true,attributionConfirmed:true};
test('channel name and reach alone cannot establish reward attribution',()=>{
 const r=evaluate(base);
 assert.equal(r.decision,'保留');
 assert.ok(r.missing.includes('流通根拠: attributionSource'));
});
test('confirmed distribution can proceed to formal review, not automatic adoption',()=>{
 assert.equal(evaluate({...base,distribution}).decision,'正式審査へ');
 const r=evaluate({...base,distribution:{...distribution,attributionConfirmed:false}});
 assert.equal(r.decision,'保留');
 assert.ok(r.missing.includes('成果の帰属確認'));
});
