// Run only on the service that owns AUTH_DB_PATH. Never commit the printed link.
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash } from 'node:crypto';
if(!process.env.AUTH_DB_PATH||!process.env.APP_ORIGIN)throw new Error('AUTH_DB_PATH and APP_ORIGIN required');
const db=new DatabaseSync(process.env.AUTH_DB_PATH);
if(db.prepare('SELECT id FROM users LIMIT 1').get())throw new Error('An administrator already exists. This command cannot create another account or reset its password.');
const token=randomBytes(32).toString('base64url'),expires=Date.now()+7*86400000;
db.prepare('INSERT INTO invitations(id,token_hash,expires,email) VALUES(1,?,?,NULL) ON CONFLICT(id) DO UPDATE SET token_hash=excluded.token_hash,expires=excluded.expires,email=NULL').run(createHash('sha256').update(token).digest('hex'),expires);
db.close();console.log(`Private one-use invitation (expires ${new Date(expires).toISOString()}):\n${process.env.APP_ORIGIN}/activate#token=${token}`);
