import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMailer} from '../lib/mail.mjs';
import {createAuth} from '../lib/auth.mjs';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
const env={SMTP_HOST:'smtp.hostinger.com',SMTP_PORT:'465',SMTP_SECURE:'true',SMTP_USER:'admin@zeqebellino.com',SMTP_PASSWORD:'secret-do-not-log',MAIL_FROM:'admin@zeqebellino.com'};
test('Central sender and safe SMTP outcomes: accepted, skipped, rejected, auth and timeout',async()=>{
 const events=[],messages=[];
 const mailer=createMailer(env,{transport:{sendMail:async m=>{messages.push(m);return {accepted:[m.to]}},verify:async()=>true},log:e=>events.push(e)});
 assert.equal(await mailer.send({to:'receiver@example.test',subject:'test',text:'private-token'}),true);assert.equal(messages[0].from.address,'admin@zeqebellino.com');assert.equal(messages[0].replyTo,'admin@zeqebellino.com');assert.equal(messages[0].disableFileAccess,true);assert.deepEqual(await mailer.verify(),{ok:true});assert.equal(events[0].event,'mail_smtp_accepted');
 assert.equal(await createMailer({}, {log:e=>events.push(e)}).send({to:'x',subject:'x',text:'x'}),false);
 for(const code of ['EAUTH','ETIMEDOUT','UNSAFE_ERROR']){const bad=createMailer(env,{transport:{sendMail:async()=>{throw Object.assign(Error('secret-do-not-log receiver@example.test private-token'),{code})}},log:e=>events.push(e)});assert.equal(await bad.send({to:'receiver@example.test',subject:'x',text:'private-token'}),false);}
 const logs=JSON.stringify(events);for(const secret of ['secret-do-not-log','receiver@example.test','private-token','UNSAFE_ERROR'])assert.ok(!logs.includes(secret));
});
test('Recovery email: generic response, one-use expiring token, session invalidation, correct sender service',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pitching-mail-')),dbPath=join(dir,'auth.sqlite'),invitation=randomBytes(32).toString('base64url'),sent=[];
 const auth=createAuth({dbPath,activationHash:createHash('sha256').update(invitation).digest('hex'),activationExpires:Date.now()+3600000,origin:'https://app.test',production:false,mailer:{configured:true,send:async mail=>{sent.push(mail);return true;}}});
 const server=createServer(async(req,res)=>{try{await auth.handle(req,res,req.url);}catch(e){res.writeHead(e.status||500,{'Content-Type':'application/json'}).end(JSON.stringify({error:e.message}));}});server.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 const post=(path,body)=>fetch(base+path,{method:'POST',headers:{Origin:'https://app.test','Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
  const first=await post('/api/activate',{token:invitation,email:'dee@example.test',name:'DEE',password:'Frase inicial privada 486'});assert.equal(first.status,200);const cookie=first.headers.get('set-cookie').split(';')[0];
  const unknown=await post('/api/recovery',{email:'unknown@example.test'});assert.equal(unknown.status,200);assert.equal(sent.length,0);
  const known=await post('/api/recovery',{email:'dee@example.test'});assert.equal(known.status,200);assert.deepEqual(await known.json(),await unknown.json());assert.equal(sent.length,1);assert.equal(sent[0].to,'dee@example.test');assert.match(sent[0].text,/https:\/\/app.test\/reset#token=/);
  const reset=sent[0].text.match(/token=([\w-]+)/)[1];
  assert.equal((await post('/api/reset',{token:reset,password:'Nueva frase muy segura 552'})).status,200);
  assert.equal((await fetch(base+'/api/me',{headers:{cookie}})).status,401);
  assert.equal((await post('/api/reset',{token:reset,password:'Otra frase muy segura 663'})).status,400);
  assert.equal((await post('/api/login',{email:'dee@example.test',password:'Frase inicial privada 486'})).status,401);
  assert.equal((await post('/api/login',{email:'dee@example.test',password:'Nueva frase muy segura 552'})).status,200);
  await post('/api/recovery',{email:'dee@example.test'});const expired=sent[1].text.match(/token=([\w-]+)/)[1];const db=new DatabaseSync(dbPath);db.prepare('UPDATE resets SET expires=?').run(Date.now()-1);db.close();
  assert.equal((await post('/api/reset',{token:expired,password:'Frase futura segura 772'})).status,400);
 }finally{await new Promise(r=>server.close(r));auth.close();await rm(dir,{recursive:true,force:true});}
});
