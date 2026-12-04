// Checks connection/authentication without sending a message or printing secrets.
import { createMailer } from '../lib/mail.mjs';
const result=await createMailer().verify();
console.log(JSON.stringify(result));
if(!result.ok)process.exitCode=1;
