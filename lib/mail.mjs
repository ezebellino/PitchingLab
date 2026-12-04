import nodemailer from 'nodemailer';
export const safeMailCode=error=>['EAUTH','ECONNECTION','ETIMEDOUT','ESOCKET','EMESSAGE','ERECIPIENT','EENVELOPE'].includes(error?.code)?error.code:'UNKNOWN';
export function createMailer(env=process.env,{transport,log=event=>console.info(JSON.stringify(event))}={}) {
 const configured=Boolean(env.SMTP_PASSWORD&&env.SMTP_USER&&env.SMTP_HOST);
 const port=Number(env.SMTP_PORT||465),secure=(env.SMTP_SECURE||'true')==='true';
 if(![465,587].includes(port)||(!secure&&port!==587))throw new Error('SMTP requires TLS on port 465 or STARTTLS on 587');
 const smtp=configured?(transport||nodemailer.createTransport({host:env.SMTP_HOST,port,secure,requireTLS:!secure,auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD},tls:{minVersion:'TLSv1.2'},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000,logger:false,debug:false})):null;
 const from={name:env.MAIL_FROM_NAME||'DEE · Pitching Lab',address:env.MAIL_FROM||'admin@zeqebellino.com'};
 return {
  configured,
  async send({to,subject,text}) {
   if(!configured){log({event:'mail_skipped',reason:'not_configured'});return false;}
   try{const result=await smtp.sendMail({from,replyTo:from.address,to,subject,text,disableFileAccess:true,disableUrlAccess:true});const accepted=result.accepted?.length>0;
    log({event:accepted?'mail_smtp_accepted':'mail_not_accepted'});return accepted;
   }catch(error){log({event:'mail_failed',code:safeMailCode(error)});return false;}
  },
  async verify(){if(!configured)return {ok:false,code:'NOT_CONFIGURED'};try{await smtp.verify();return {ok:true};}catch(error){return {ok:false,code:safeMailCode(error)};}}
 };
}
