(async()=>{
const {JSDOM}=require(process.env.JSDOM_PATH||'jsdom');
const fs=require('fs'),assert=require('node:assert/strict');
const root=require('path').resolve(__dirname,'..');
const html=fs.readFileSync(root+'/dist/index.html','utf8');
const code=fs.readFileSync(root+'/dist/app.js','utf8');
const dom=new JSDOM(html,{url:'https://diegote.test',runScripts:'outside-only'});
const w=dom.window,d=w.document;
w.structuredClone=structuredClone;w.confirm=()=>true;w.URL.createObjectURL=()=> 'blob:test';w.URL.revokeObjectURL=()=>{};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
w.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/jpeg;base64,VEVTVA==';
w.pitchingSession={user:{id:1,email:'dee@example.test',name:'DEE',role:'admin',whatsapp:'5491123456789'},csrf:'test-csrf'};
w.pitchingApi=async(path,body)=>{if(path==='/api/profile')w.pitchingSession.user={...w.pitchingSession.user,...body};return {user:w.pitchingSession.user};};
w.pitchingData={revision:0,data:{players:[],feedback:[],records:[]}};
w.pitchingInsights=await import('../dist/insights.js');
let stored;
const oldApi=w.pitchingApi;w.pitchingApi=async(path,body)=>{if(path==='/api/training'){stored=structuredClone(body.data);return {revision:body.revision+1};}return oldApi(path,body);};
const flush=()=>new Promise(r=>setImmediate(r));
w.eval(code);
d.querySelector('[data-view="jugadores"]').click();
assert.equal(d.querySelectorAll('.player').length,0);
for (const name of ['Lucía Fernández','Tomás Rodríguez','Valentina López']) {
 const form=d.querySelector('#playerForm');form.elements.name.value=name;
 form.dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();
}
d.querySelector('[data-view="inicio"]').click();
assert.match(d.querySelector('h1').textContent,/detalle/);
d.querySelector('[data-view="jugadores"]').click();
assert.equal(d.querySelectorAll('.player').length,3);
const search=d.querySelector('#search');search.value='lucía';search.dispatchEvent(new w.Event('input'));assert.equal(d.querySelectorAll('.player').length,1);
search.value='no coincide';search.dispatchEvent(new w.Event('input'));assert.match(d.querySelector('#playerCards').textContent,/No hay jugadores/);
d.querySelector('[data-add]').click();assert.equal(d.querySelector('dialog').open,true);
const form=d.querySelector('#playerForm');form.elements.name.value='<img src=x onerror=alert(1)>';form.elements.goal.value='Control y seguimiento';form.dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();assert.equal(d.querySelectorAll('.player').length,4);assert.equal(d.querySelectorAll('.player img').length,0);
d.querySelector('[data-review]').click();
d.querySelector('#saveFeedback').click();assert.match(d.querySelector('#toast').textContent,/capturá/);
d.querySelector('#demoCapture').click();d.querySelector('#focus').value='Apoyo del pie';d.querySelector('#note').value='Revisar juntos la posición.';d.querySelector('#exercise').value='Comparar en la próxima sesión.';
d.querySelector('#saveFeedback').click();await flush();assert.equal(d.querySelectorAll('.feedback article').length,1);assert.match(d.querySelector('.feedback').textContent,/Apoyo del pie/);
let saved=stored;assert.equal(saved.players.length,4);assert.equal(saved.feedback.length,1);assert.equal(saved.feedback[0].demo,true);
d.querySelector('[data-view="inicio"]').click();d.querySelector('[data-view="devoluciones"]').click();assert.equal(d.querySelectorAll('.feedback article').length,1);
d.querySelector('[data-delete]').click();await flush();assert.equal(stored.feedback.length,0);assert.match(d.querySelector('main').textContent,/Todavía no hay/);
console.log('PASS: inicio vacío y perfil autenticado; navegación, búsqueda, creación, escape de contenido, validación, captura demo, guardado, historial y eliminación.');
d.querySelector('[data-view="perfil"]').click();
assert.equal(d.querySelector('#profileForm').elements.whatsapp.value,'+5491123456789');
assert.equal(d.querySelector('#passwordForm').elements.password.minLength,12);

d.querySelector('[data-view="evolucion"]').click();assert.match(d.querySelector('main').textContent,/Evolución/);
d.querySelector('#addRecord').click();const rec=d.querySelector('#recordForm');rec.elements.pitches.value='10';rec.elements.strikes.value='11';rec.dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();assert.equal(d.querySelector('#recordError').hidden,false);
rec.elements.date.value=new Date().toISOString().slice(0,10);rec.elements.velocity.value='80';rec.elements.strikes.value='6';rec.dispatchEvent(new w.Event('submit',{cancelable:true}));await flush();assert.equal(stored.records.length,1);assert.match(d.querySelector('#progressReport').textContent,/60%/);
d.querySelector('[data-remove-record]').click();await flush();assert.equal(stored.records.length,0);
dom.window.close();


})().catch(e=>{console.error(e);process.exit(1)});
