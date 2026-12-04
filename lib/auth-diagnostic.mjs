// Optional operator-only startup check. Never outputs email, password hash or tokens.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
export function checkAuthStorage(dbPath,email) {
 const db=new DatabaseSync(dbPath,{readOnly:true});
 try {
  const normalized=email.trim().toLowerCase();
  const user=db.prepare('SELECT password FROM users WHERE email=?').get(normalized);
  const parts=user?.password?.split('$');
  const limit=db.prepare('SELECT count,until FROM limits WHERE id=?').get('login:'+createHash('sha256').update(normalized).digest('hex'));
  return {event:'auth_storage_check',accounts:db.prepare('SELECT count(*) AS n FROM users').get().n,emailMatches:Boolean(user),passwordFormatValid:Boolean(parts&&parts.length===6&&parts[0]==='scrypt'&&parts[1]==='65536'&&parts[2]==='8'&&parts[3]==='2'&&/^[\w-]{43}$/.test(parts[4])&&/^[a-f0-9]{128}$/.test(parts[5])),loginThrottled:Boolean(limit&&limit.count>10&&limit.until>Date.now())};
 } finally {db.close();}
}
