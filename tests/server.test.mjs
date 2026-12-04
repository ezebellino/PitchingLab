import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
const origin='https://pitching.example';
async function boot(dbPath,invitation){
 const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,PORT:'0',NODE_ENV:'production',APP_ORIGIN:origin,AUTH_DB_PATH:dbPath,ADMIN_EMAIL:'',ADMIN_ACTIVATION_HASH:createHash('sha256').update(invitation).digest('hex'),ADMIN_ACTIVATION_EXPIRES:String(Date.now()+3600000)},stdio:['ignore','pipe','pipe']});
 let stderr='';child.stderr.on('data',b=>stderr+=b);
 const port=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout '+stderr)),5000);child.once('exit',c=>{clearTimeout(timer);reject(Error('Startup failed '+c+' '+stderr));});let output='';child.stdout.on('data',b=>{output+=b;const m=output.match(/listening on (\d+)/);if(m){clearTimeout(timer);resolve(m[1]);}});});
 return {url:`http://127.0.0.1:${port}`,async stop(){const exited=once(child,'exit');child.kill('SIGTERM');await exited;}};
}
test('Authentication: one-use invitation, protected routes, sessions, CSRF, profile, password, throttling and restart',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pitching-auth-')),dbPath=join(dir,'auth.sqlite'),invitation=randomBytes(32).toString('base64url');let app=await boot(dbPath,invitation);
 let session='',csrf='';
 const request=async(path,{method='GET',body,headers={},cookie=session}={})=>fetch(app.url+path,{method,redirect:'manual',headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),Cookie:cookie,'X-CSRF-Token':csrf,...headers},body:body?JSON.stringify(body):undefined});
 const post=(path,body,extra={})=>request(path,{method:'POST',body,...extra});
 try{
  assert.equal((await request('/')).status,303);assert.equal((await request('/app.js')).status,303);assert.equal((await request('/api/me')).status,401);assert.equal((await request('/api/training')).status,401);
  assert.equal((await request('/login')).status,200);assert.equal((await request('/activate')).status,200);
  assert.deepEqual(await(await request('/health')).json(),{status:'ok'});
  for(const path of ['/lib/auth.mjs','/.data/auth.sqlite','/.env','/README.md','/package.json','/.openai/hosting.json'])assert.equal((await request(path)).status,404,path);
  const registration={token:invitation,email:'dee@example.test',name:'DEE',password:'Una frase segura de prueba 472',whatsapp:'+54 9 11 2345-6789'};
  assert.equal((await post('/api/activate',registration,{headers:{Origin:'https://other.example'}})).status,403);
  assert.equal((await post('/api/activate',{...registration,token:'x'.repeat(43)})).status,400);
  assert.equal((await post('/api/activate',{...registration,password:'short'})).status,400);
  const activated=await post('/api/activate',registration);assert.equal(activated.status,200);assert.match(activated.headers.get('set-cookie'),/HttpOnly; SameSite=Lax; Max-Age=604800; Secure/);
  session=activated.headers.get('set-cookie').split(';')[0];let data=await activated.json();csrf=data.csrf;assert.equal(data.user.onboardingSeen,false);assert.equal(data.user.role,'admin');assert.equal(data.user.email,registration.email);assert.equal(data.user.whatsapp,'5491123456789');assert.equal(data.user.password,undefined);
  assert.equal((await post('/api/activate',registration)).status,400);
  assert.equal((await(await post('/api/activate',registration)).json()).code,'ACCOUNT_ALREADY_CREATED');
  assert.equal((await request('/activate')).headers.get('location'),'/#');
  const reopened=await request('/activate',{cookie:''});assert.equal(reopened.status,303);assert.equal(reopened.headers.get('location'),'/login?notice=activated#');
  assert.equal((await request('/')).status,200);assert.equal((await request('/app.js')).status,200);assert.equal((await request('/session.js')).status,200);
  const head=await request('/',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
  const invalid=await post('/api/login',{email:registration.email,password:'wrong'});assert.equal(invalid.status,401);
  assert.equal((await post('/api/login',{email:'nobody@example.test',password:'wrong'})).status,401);
  assert.equal((await post('/api/profile',{name:'D',whatsapp:'123'},{headers:{'X-CSRF-Token':'wrong'}})).status,403);
  assert.equal((await post('/api/profile',{name:'D',whatsapp:'https://bad.example'})).status,400);
  assert.equal((await post('/api/profile',{name:'Diego',whatsapp:'+54 9 11 9876-5432'})).status,200);

  assert.equal((await post('/api/onboarding',{}, {headers:{'X-CSRF-Token':'wrong'}})).status,403);
  assert.equal((await post('/api/onboarding',{})).status,200);
  assert.equal((await(await request('/api/me')).json()).user.onboardingSeen,true);
  const training={players:[{id:'p1',name:'Pitcher',group:'Personalizados',hand:'Derecha',goal:'Control'}],feedback:[],records:[{id:'r1',playerId:'p1',date:'2026-01-01',context:'bullpen',velocity:80,pitches:10,strikes:6,note:'Primera medición'}]};
  assert.equal((await post('/api/training',{revision:0,data:training},{headers:{'X-CSRF-Token':'wrong'}})).status,403);
  assert.equal((await post('/api/training',{revision:0,data:training},{headers:{Origin:'https://wrong.test'}})).status,403);
  assert.equal((await post('/api/training',{revision:0,data:{...training,records:[{...training.records[0],strikes:11}]}})).status,400);
  assert.equal((await post('/api/training',{revision:0,data:training})).status,200);
  assert.equal((await post('/api/training',{revision:0,data:training})).status,409);
  assert.equal((await(await request('/api/training')).json()).data.records[0].strikes,6);
  const login=await post('/api/login',{email:registration.email.toUpperCase(),password:registration.password},{cookie:''});assert.equal(login.status,200);const other=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await(await request('/api/me',{cookie:other})).json()).user.whatsapp,'5491198765432');
  await app.stop();app=await boot(dbPath,invitation);assert.equal((await(await request('/api/me')).json()).user.onboardingSeen,true);assert.equal((await(await request('/api/training')).json()).data.records[0].velocity,80);assert.equal((await request('/api/me')).status,200);assert.equal((await post('/api/activate',registration)).status,400);
  const newPassword='Otra frase privada para pruebas 993';
  const changed=await post('/api/password',{currentPassword:registration.password,password:newPassword});assert.equal(changed.status,200);const previous=session;session=changed.headers.get('set-cookie').split(';')[0];csrf=(await changed.json()).csrf;
  assert.equal((await request('/api/me',{cookie:other})).status,401);assert.equal((await request('/api/me',{cookie:previous})).status,401);
  assert.equal((await post('/api/login',{email:registration.email,password:registration.password})).status,401);
  assert.equal((await post('/api/login',{email:registration.email,password:newPassword})).status,200);
  assert.equal((await post('/api/logout',{})).status,200);assert.equal((await request('/api/me')).status,401);
  for(let i=0;i<10;i++)assert.equal((await post('/api/login',{email:'throttle@example.test',password:'wrong'})).status,401);
  assert.equal((await post('/api/login',{email:'throttle@example.test',password:'wrong'})).status,429);
  const db=new DatabaseSync(dbPath);const user=db.prepare('SELECT * FROM users').get();assert.notEqual(user.password,newPassword);assert.match(user.password,/^scrypt\$/);assert.equal(db.prepare('SELECT count(*) AS n FROM invitations').get().n,0);db.close();
 }finally{await app.stop();await rm(dir,{recursive:true,force:true});}
});
test('Concurrent invitation claims create exactly one admin',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pitching-race-')),token=randomBytes(32).toString('base64url');const app=await boot(join(dir,'auth.sqlite'),token);
 try{const results=await Promise.all(['first','second'].map(name=>fetch(app.url+'/api/activate',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({token,email:name+'@example.test',name,password:'Contraseña larga de pruebas 435'})})));assert.deepEqual(results.map(x=>x.status).sort(),[200,400]);}finally{await app.stop();await rm(dir,{recursive:true,force:true});}
});
