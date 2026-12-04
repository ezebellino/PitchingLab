import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createAuth } from './lib/auth.mjs';
import { createMailer } from './lib/mail.mjs';
const mailer=createMailer();
const production=process.env.NODE_ENV==='production';
const origin=process.env.APP_ORIGIN;
if(production&&!process.env.AUTH_DB_PATH)throw new Error('AUTH_DB_PATH must point to persistent storage');
const auth=createAuth({dbPath:process.env.AUTH_DB_PATH||'./.data/auth.sqlite',adminEmail:process.env.ADMIN_EMAIL,activationHash:process.env.ADMIN_ACTIVATION_HASH,activationExpires:process.env.ADMIN_ACTIVATION_EXPIRES,production,origin,mailer});
if(process.env.AUTH_DIAGNOSTIC_EMAIL){try{const {checkAuthStorage}=await import('./lib/auth-diagnostic.mjs');console.info('AUTH_STORAGE_CHECK '+JSON.stringify(checkAuthStorage(process.env.AUTH_DB_PATH,process.env.AUTH_DIAGNOSTIC_EMAIL)));}catch{console.info('AUTH_STORAGE_CHECK unavailable');}}
const assets=new Map(await Promise.all(['index.html','app.js','style.css','login.html','login.js','auth.css','session.js','insights.js','logo.png','favicon.ico','apple-touch-icon.png','guide.js','guide.css','vendor/driver.js','vendor/driver.css'].map(async file=>[file,{body:await readFile(new URL('./dist/'+file,import.meta.url)),type:file.endsWith('.png')?'image/png':file.endsWith('.ico')?'image/x-icon':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/css; charset=utf-8'}])));
const port=Number(process.env.PORT??3000);
if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Invalid PORT');
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if(production)res.setHeader('Strict-Transport-Security','max-age=31536000');
  const path=(req.url||'/').split('?')[0];
  try{
    if(path.startsWith('/api/'))return await auth.handle(req,res,path);
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
    if(path==='/health'){res.writeHead(200,{'Content-Type':'application/json'}).end(req.method==='HEAD'?undefined:'{"status":"ok"}');return;}
    const file=({'/':'index.html','/index.html':'index.html','/app.js':'app.js','/style.css':'style.css','/login':'login.html','/activate':'login.html','/forgot':'login.html','/reset':'login.html','/login.js':'login.js','/auth.css':'auth.css','/session.js':'session.js','/insights.js':'insights.js','/logo.png':'logo.png','/favicon.ico':'favicon.ico','/apple-touch-icon.png':'apple-touch-icon.png','/guide.js':'guide.js','/guide.css':'guide.css','/vendor/driver.js':'vendor/driver.js','/vendor/driver.css':'vendor/driver.css'})[path];
    if(!file){res.writeHead(404).end();return;}
    const user=auth.session(req);
    // An explicit empty fragment prevents browsers carrying the invitation token
    // into the login URL when following this redirect.
    if(path==='/activate'&&auth.hasAdmin()){res.writeHead(303,{Location:user?'/#':'/login?notice=activated#'}).end();return;}
    if(['index.html','app.js','session.js','insights.js','guide.js','vendor/driver.js'].includes(file)&&!user){res.writeHead(303,{Location:'/login'}).end();return;}
    if(path==='/login'&&user){res.writeHead(303,{Location:'/'}).end();return;}
    const asset=assets.get(file);res.writeHead(200,{'Content-Type':asset.type,'Content-Length':asset.body.length}).end(req.method==='HEAD'?undefined:asset.body);
  }catch(error){const status=error.status||500;if(status===429)res.setHeader('Retry-After','900');if(status===500)console.error('Request failed',error.code||error.name);res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify({error:status===500?'Ocurrió un error. Intentá nuevamente.':error.message}));}
});
server.requestTimeout=15000;server.headersTimeout=10000;
server.listen(port,'0.0.0.0',()=>console.log(`PitchingLab listening on ${server.address().port}`));
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{server.close(()=>{auth.close();process.exit(0);});setTimeout(()=>process.exit(1),8000).unref();});
