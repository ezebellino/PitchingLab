import { validateTraining } from './training.mjs';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
const hash = value => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('base64url');
const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const emailValid = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const phone = value => typeof value === 'string' ? value.trim().replace(/^\+/, '').replace(/[\s()-]/g, '') : null;
const passwordValid = value => typeof value === 'string' && value.length >= 12 && Buffer.byteLength(value) <= 128;
const parameters = { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 };
let activeHashes = 0;
async function key(password, salt) {
  if (activeHashes >= 2) throw Object.assign(new Error('El servidor está ocupado. Intentá nuevamente.'), { status: 503 });
  activeHashes++;
  try { return await derive(password, salt, 64, parameters); } finally { activeHashes--; }
}
async function encodePassword(password) {
  const salt = token();
  return `scrypt$65536$8$2$${salt}$${(await key(password, salt)).toString('hex')}`;
}
async function verify(password, stored) {
  const parts = stored?.split('$');
  const salt = parts?.[4] || 'pitching-lab-dummy-salt';
  const expected = parts?.[5] && /^[a-f0-9]{128}$/.test(parts[5]) ? Buffer.from(parts[5], 'hex') : Buffer.alloc(64);
  return timingSafeEqual(await key(password, salt), expected) && Boolean(stored);
}
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
export function createAuth({ dbPath, adminEmail, activationHash, activationExpires, production, origin, mailer }) {
  if (!dbPath || (production && !origin?.startsWith('https://'))) throw new Error('Authentication storage and HTTPS APP_ORIGIN required');
  mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT 'DEE', role TEXT NOT NULL CHECK(role='admin'), password TEXT, whatsapp TEXT NOT NULL DEFAULT '', activation_hash TEXT, activation_expires INTEGER, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invitations (id INTEGER PRIMARY KEY CHECK(id=1), token_hash TEXT NOT NULL, expires INTEGER NOT NULL, email TEXT);
    CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), csrf TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS resets (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS training (user_id INTEGER PRIMARY KEY REFERENCES users(id), revision INTEGER NOT NULL, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS limits (id TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL);`);
  if(!db.prepare('PRAGMA table_info(users)').all().some(column=>column.name==='onboarding_seen'))db.exec('ALTER TABLE users ADD COLUMN onboarding_seen INTEGER NOT NULL DEFAULT 0');
  const email = normalize(adminEmail);
  if (adminEmail && !emailValid(email)) throw new Error('Invalid ADMIN_EMAIL');
  if (/^[a-f0-9]{64}$/.test(activationHash || '') && Number(activationExpires) > Date.now() && !db.prepare('SELECT id FROM users LIMIT 1').get()) {
    db.prepare('INSERT INTO invitations(id,token_hash,expires,email) VALUES (1,?,?,?) ON CONFLICT(id) DO NOTHING').run(activationHash,Number(activationExpires),email||null);
  }
  const cookieName = production ? '__Host-pitching_session' : 'pitching_session';
  const cookie = (value, age) => `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${production ? '; Secure' : ''}`;
  const clean = () => { db.prepare('DELETE FROM resets WHERE expires <= ?').run(Date.now()); db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now()); db.prepare('DELETE FROM limits WHERE until <= ?').run(Date.now()); };
  const cleanup = setInterval(clean, 60_000); cleanup.unref(); clean();
  function limit(id, max) {
    const now = Date.now();
    db.prepare('INSERT INTO limits(id,count,until) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END, until=CASE WHEN until<=? THEN excluded.until ELSE until END').run(id, now+15*60_000, now, now);
    if (db.prepare('SELECT count FROM limits WHERE id=?').get(id).count > max) fail(429, 'Demasiados intentos. Volvé a intentar en 15 minutos.');
  }
  function session(req) {
    const raw = (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    if (!raw || !/^[\w-]{43}$/.test(raw)) return null;
    return db.prepare('SELECT users.*, sessions.id AS session_id, sessions.csrf FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.id=? AND sessions.expires>?').get(hash(raw), Date.now()) || null;
  }
  const profile = u => ({ id:u.id, email:u.email, name:u.name, role:u.role, whatsapp:u.whatsapp, onboardingSeen:Boolean(u.onboarding_seen) });
  function newSession(userId, res) {
    const raw=token(), csrf=token();
    db.prepare('INSERT INTO sessions(id,user_id,csrf,expires) VALUES (?,?,?,?)').run(hash(raw), userId, csrf, Date.now()+7*86400_000);
    res.setHeader('Set-Cookie', cookie(raw, 7*86400));
    return csrf;
  }
  function sameOrigin(req) {
    const expected = origin || `http://${req.headers.host}`;
    if (req.headers.origin !== expected || !String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) fail(403, 'Solicitud no permitida. Recargá la página.');
  }
  async function body(req, maxBytes=16*1024) {
    return await new Promise((resolve,reject) => {
      let data='', size=0, exceeded=false;
      req.on('data', chunk => {size+=chunk.length;if(size>maxBytes){if(!exceeded){exceeded=true;reject(Object.assign(new Error('Solicitud demasiado grande.'),{status:413}));}return;}data+=chunk;});
      req.on('end',()=>{if(exceeded)return;try{const parsed=JSON.parse(data);if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')throw Error();resolve(parsed);}catch{reject(Object.assign(new Error('Solicitud inválida.'),{status:400}));}});
      req.on('error',reject);
    });
  }
  async function handle(req,res,path) {
    const json = (status,data) => {res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
    if(path==='/api/me' && req.method==='GET') {const u=session(req);return u?json(200,{user:profile(u),csrf:u.csrf}):json(401,{error:'Iniciá sesión para continuar.'});}
    if(path==='/api/training') {
      const u=session(req);if(!u)return json(401,{error:'Iniciá sesión para continuar.'});
      const current=()=>db.prepare('SELECT revision,data FROM training WHERE user_id=?').get(u.id);
      if(req.method==='GET'){const row=current();return json(200,{revision:row?.revision||0,data:row?JSON.parse(row.data):{players:[],feedback:[],records:[]}});}
      if(req.method!=='POST')return json(405,{error:'Método no permitido.'});
      sameOrigin(req);if(req.headers['x-csrf-token']!==u.csrf)fail(403,'Solicitud no permitida. Recargá la página.');
      const input=await body(req,12*1024*1024),data=validateTraining(input.data);
      if(!Number.isSafeInteger(input.revision)||input.revision<0)fail(400,'Versión de historial inválida.');
      // Compare and replace without an await: concurrent tabs cannot silently overwrite data.
      const revision=current()?.revision||0;
      if(input.revision!==revision)fail(409,'El historial cambió en otra pestaña o dispositivo. Recargá la página para ver la última versión antes de volver a guardar.');
      db.prepare('INSERT INTO training(user_id,revision,data) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET revision=excluded.revision,data=excluded.data').run(u.id,revision+1,JSON.stringify(data));
      return json(200,{revision:revision+1});
    }
    const mutations=['/api/login','/api/activate','/api/logout','/api/profile','/api/password','/api/recovery','/api/reset','/api/onboarding'];
    if(!mutations.includes(path))return json(404,{error:'No encontrado.'});
    if(req.method!=='POST')return json(405,{error:'Método no permitido.'});
    sameOrigin(req);
    if(['/api/login','/api/activate','/api/recovery','/api/reset'].includes(path))limit('auth-global',200);
    const input=await body(req);
    if(path==='/api/recovery'){
      if(!mailer?.configured)fail(503,'La recuperación por correo todavía no está habilitada. Contactá al administrador del proyecto.');
      const email=normalize(input.email);limit('recovery:'+hash(email),3);
      const u=db.prepare('SELECT id,email FROM users WHERE email=?').get(email);
      if(u){
        const raw=token(),digest=hash(raw);db.prepare('INSERT INTO resets(token_hash,user_id,expires) VALUES(?,?,?)').run(digest,u.id,Date.now()+30*60_000);
        const link=origin+'/reset#token='+raw;
        // Return the same response immediately for every address. Never log recipient or link.
        void mailer.send({to:u.email,subject:'Restablecé tu contraseña · DEE Pitching Lab',text:'Recibimos una solicitud para restablecer tu contraseña de DEE · Pitching Lab.\n\nAbrí este enlace privado (válido por 30 minutos y una sola vez):\n'+link+'\n\nSi no solicitaste este cambio, ignorá este correo. Tu contraseña no cambiará.\n\nDEE · Pitching Lab'}).then(accepted=>{if(!accepted)db.prepare('DELETE FROM resets WHERE token_hash=?').run(digest);}).catch(()=>console.error('Recovery mail task failed'));
      }
      return json(200,{message:'Si el correo corresponde a una cuenta, recibirás un enlace para recuperar el acceso.'});
    }
    if(path==='/api/reset'){
      limit('reset',20);
      if(typeof input.token!=='string'||!/^[\w-]{43}$/.test(input.token))fail(400,'El enlace no es válido o venció. Solicitá uno nuevo.');
      const digest=hash(input.token),reset=db.prepare('SELECT * FROM resets WHERE token_hash=? AND expires>?').get(digest,Date.now());
      if(!reset)fail(400,'El enlace no es válido o venció. Solicitá uno nuevo.');
      if(!passwordValid(input.password))fail(400,'La nueva contraseña debe tener al menos 12 caracteres y hasta 128 bytes.');
      const encoded=await encodePassword(input.password);
      db.exec('BEGIN IMMEDIATE');
      try{
        const current=db.prepare('SELECT * FROM resets WHERE token_hash=? AND expires>?').get(digest,Date.now());
        if(!current)fail(400,'El enlace ya fue utilizado o venció.');
        db.prepare('UPDATE users SET password=? WHERE id=?').run(encoded,current.user_id);
        db.prepare('DELETE FROM sessions WHERE user_id=?').run(current.user_id);
        db.prepare('DELETE FROM resets WHERE user_id=?').run(current.user_id);db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      res.setHeader('Set-Cookie',cookie('',0));return json(200,{ok:true});
    }
    if(path==='/api/login'){
      const email=normalize(input.email);limit('login:'+hash(email),10);
      const u=db.prepare('SELECT * FROM users WHERE email=?').get(email);
      const pass=typeof input.password==='string'&&Buffer.byteLength(input.password)<=128?input.password:'';
      const valid=await verify(pass,u?.password);
      if(!valid||db.prepare('SELECT password FROM users WHERE id=?').get(u.id)?.password!==u.password)fail(401,'Correo o contraseña incorrectos.');
      db.prepare('DELETE FROM limits WHERE id=?').run('login:'+hash(email));
      const csrf=newSession(u.id,res);return json(200,{user:profile(u),csrf});
    }
    if(path==='/api/activate'){
      limit('activation',20);
      if(db.prepare('SELECT id FROM users LIMIT 1').get())return json(400,{code:'ACCOUNT_ALREADY_CREATED',error:'La cuenta ya fue creada. Iniciá sesión con tu correo y contraseña.'});
      if(typeof input.token!=='string'||!/^[\w-]{43}$/.test(input.token))fail(400,'El enlace de activación no es válido o venció.');
      const invite=db.prepare('SELECT * FROM invitations WHERE token_hash=? AND expires>?').get(hash(input.token),Date.now());
      if(!invite||db.prepare('SELECT id FROM users LIMIT 1').get())fail(400,'El enlace de activación no es válido o venció.');
      const email=normalize(input.email), name=typeof input.name==='string'?input.name.trim():'', number=phone(input.whatsapp??'');
      if(!emailValid(email)||(invite.email&&email!==invite.email))fail(400,'Ingresá un correo válido para la cuenta invitada.');
      if(!name||name.length>80)fail(400,'Ingresá tu nombre (hasta 80 caracteres).');
      if(number===null||(number&&!/^[1-9]\d{7,14}$/.test(number)))fail(400,'Ingresá un WhatsApp válido con código de país, o dejalo vacío.');
      if(!passwordValid(input.password))fail(400,'Usá al menos 12 caracteres y hasta 128 bytes para la contraseña.');
      const encoded=await encodePassword(input.password);
      let userId;
      db.exec('BEGIN IMMEDIATE');
      try {
        const current=db.prepare('SELECT id FROM invitations WHERE token_hash=? AND expires>?').get(hash(input.token),Date.now());
        if(!current||db.prepare('SELECT id FROM users LIMIT 1').get())fail(400,'El enlace ya fue utilizado o venció.');
        userId=db.prepare("INSERT INTO users(email,name,role,password,whatsapp,created_at) VALUES (?,?,'admin',?,?,?)").run(email,name,encoded,number,Date.now()).lastInsertRowid;
        db.prepare('DELETE FROM invitations').run();db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      const u=db.prepare('SELECT * FROM users WHERE id=?').get(userId),csrf=newSession(u.id,res);return json(200,{user:profile(u),csrf});
    }
    const u=session(req);if(!u)fail(401,'La sesión venció. Volvé a ingresar.');
    if(req.headers['x-csrf-token']!==u.csrf)fail(403,'Solicitud no permitida. Recargá la página.');
    if(path==='/api/onboarding'){db.prepare('UPDATE users SET onboarding_seen=1 WHERE id=?').run(u.id);return json(200,{user:profile({...u,onboarding_seen:1})});}
    if(path==='/api/logout'){
      db.prepare('DELETE FROM sessions WHERE id=?').run(u.session_id);res.setHeader('Set-Cookie',cookie('',0));return json(200,{ok:true});
    }
    if(path==='/api/profile'){
      const number=phone(input.whatsapp), name=typeof input.name==='string'?input.name.trim():'';
      if(!name||name.length>80)fail(400,'Ingresá un nombre de hasta 80 caracteres.');
      if(number===null||(number&&!/^[1-9]\d{7,14}$/.test(number)))fail(400,'Ingresá un WhatsApp válido con código de país, o dejalo vacío.');
      db.prepare('UPDATE users SET name=?,whatsapp=? WHERE id=?').run(name,number,u.id);
      return json(200,{user:profile({...u,name,whatsapp:number})});
    }
    if(path==='/api/password'){
      limit('password:'+u.id,10);
      if(!passwordValid(input.password))fail(400,'La nueva contraseña debe tener al menos 12 caracteres y hasta 128 bytes.');
      if(typeof input.currentPassword!=='string'||Buffer.byteLength(input.currentPassword)>128||!(await verify(input.currentPassword,u.password)))fail(400,'La contraseña actual no es correcta.');
      const encoded=await encodePassword(input.password);
      // No await in this transaction: replacement and session revocation are atomic.
      db.exec('BEGIN IMMEDIATE');
      try {const changed=db.prepare('UPDATE users SET password=? WHERE id=? AND password=?').run(encoded,u.id,u.password);if(changed.changes!==1)fail(409,'La contraseña cambió. Volvé a ingresar.');db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id);db.prepare('DELETE FROM resets WHERE user_id=?').run(u.id);db.exec('COMMIT');}catch(error){db.exec('ROLLBACK');throw error;}
      const csrf=newSession(u.id,res);return json(200,{ok:true,csrf});
    }
  }
  return {session,handle,hasAdmin:()=>Boolean(db.prepare('SELECT id FROM users LIMIT 1').get()),close(){clearInterval(cleanup);db.close();}};
}
