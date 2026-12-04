// Validate and whitelist the account's training records, including legacy backups.
export function validateTraining(input) {
 const bad=()=>{throw Object.assign(new Error('El historial contiene datos inválidos o supera los límites permitidos.'),{status:400});};
 const str=(v,n)=>typeof v==='string'&&v.length<=n;
 const id=v=>str(v,80)&&/^[a-zA-Z0-9-]+$/.test(v);
 const date=v=>str(v,40)&&Number.isFinite(Date.parse(v));
 const number=(v,min,max)=>v===null||(typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max);
 if(!input||!Array.isArray(input.players)||!Array.isArray(input.feedback))bad();
 const records=input.records??[];
 if(!Array.isArray(records)||input.players.length>500||input.feedback.length>500||records.length>5000)bad();
 const unique=list=>new Set(list.map(x=>x.id)).size===list.length;
 const players=input.players.map(p=>{if(!p||!id(p.id)||!str(p.name,80)||!p.name.trim()||!str(p.group,80)||!str(p.hand,30)||!str(p.goal,300))bad();return {id:p.id,name:p.name,group:p.group,hand:p.hand,goal:p.goal,demo:p.demo===true};});
 const exists=pid=>players.some(p=>p.id===pid);
 const feedback=input.feedback.map(f=>{
  if(!f||!id(f.id)||!exists(f.playerId)||!str(f.focus,100)||!str(f.note,2000)||!str(f.exercise,1000)||!number(f.time,0,86400)||f.time===null||!date(f.date)||!str(f.image,2500000)||!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(f.image)||!['pendiente','trabajando','resuelta'].includes(f.status??'pendiente')||(f.resolvedAt!=null&&!date(f.resolvedAt)))bad();
  return {id:f.id,playerId:f.playerId,focus:f.focus,note:f.note,exercise:f.exercise,time:f.time,date:f.date,image:f.image,demo:f.demo===true,status:f.status??'pendiente',resolvedAt:f.status==='resuelta'?(f.resolvedAt||f.date):null};
 });
 const normalized=records.map(r=>{
  if(!r||!id(r.id)||!exists(r.playerId)||!str(r.date,10)||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!date(r.date)||new Date(r.date).toISOString().slice(0,10)!==r.date||r.date>new Date().toISOString().slice(0,10)||!['bullpen','partido','ejercicio'].includes(r.context)||!str(r.note,2000)||!number(r.velocity,1,200)||!number(r.pitches,1,1000)||!number(r.strikes,0,1000)||(r.pitches!==null&&!Number.isInteger(r.pitches))||(r.strikes!==null&&(!Number.isInteger(r.strikes)||r.pitches===null||r.strikes>r.pitches)))bad();
  return {id:r.id,playerId:r.playerId,date:r.date,context:r.context,velocity:r.velocity,pitches:r.pitches,strikes:r.strikes,note:r.note};
 });
 if(!unique(players)||!unique(feedback)||!unique(normalized))bad();
 return {players,feedback,records:normalized};
}
