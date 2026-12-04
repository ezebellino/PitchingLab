import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarize} from '../dist/insights.js';
import {validateTraining} from '../lib/training.mjs';
const player={id:'p1',name:'Dee',group:'Personalizados',hand:'Derecha',goal:''};
const r=(id,date,velocity,pitches,strikes,context='bullpen')=>({id,playerId:'p1',date,velocity,pitches,strikes,context,note:''});
test('Report uses paired counts, distinct dates, comparable contexts and excludes practice corrections',()=>{
 const data={players:[player],records:[r('a','2026-12-01',80,10,5),r('b','2026-12-02',84,90,72),r('c','2026-12-02',null,20,null)],feedback:[{playerId:'p1',date:'2026-12-01',demo:true,status:'resuelta'},{playerId:'p1',date:'2026-12-01',status:'pendiente'}]};
 let s=summarize(data,'p1',{days:30,today:'2026-12-04'});assert.equal(s.strikeRate,77);assert.equal(s.delta,4);assert.equal(s.feedback.length,1);assert.equal(s.resolved,0);
 data.records.push(r('d','2026-12-03',90,10,0,'partido'));s=summarize(data,'p1',{days:30,today:'2026-12-04'});assert.equal(s.delta,null);
 assert.equal(summarize(data,'p1',{days:30,today:'2026-12-04',context:'bullpen'}).delta,4);
 assert.equal(summarize(data,'p1',{days:1,today:'2026-12-04'}).strikeRate,null);
 assert.equal(summarize({...data,records:[r('x','2026-12-01',80,null,null),r('y','2026-12-01',84,null,null)]},'p1',{days:0}).delta,null);
});
test('Training validation rejects broken references, impossible counts, invalid dates and duplicate records',()=>{
 const valid={players:[player],feedback:[],records:[r('r1','2026-01-01',null,10,0)]};assert.equal(validateTraining(valid).records[0].strikes,0);
 for(const changes of [{playerId:'other'},{strikes:11},{strikes:1,pitches:null},{date:'2026-02-31'},{velocity:NaN},{pitches:1.5}])assert.throws(()=>validateTraining({...valid,records:[{...valid.records[0],...changes}]}));
 assert.throws(()=>validateTraining({...valid,records:[valid.records[0],valid.records[0]]}));
 assert.deepEqual(validateTraining({players:[],feedback:[]}).records,[]);
});
