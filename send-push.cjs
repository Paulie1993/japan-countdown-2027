'use strict';
const webpush=require('web-push');
const {DEPARTURE,duration,remaining,upcoming}=require('./countdown.js');
const SUPABASE_URL='https://rnfjmqnrfopfamokaowk.supabase.co';
const SUPABASE_PUBLIC_KEY='sb_publishable_1GnJHy9oFIKGN4Q0u-fA3Q_3GH4a-Nk';
const SITE='https://paulie1993.github.io/japan-countdown-2027/';
const {VAPID_PUBLIC,VAPID_PRIVATE,PUSH_SENDER_TOKEN}=process.env;

function validEndpoint(endpoint) {
  try {
    const u = new URL(endpoint);

    if (
      u.protocol !== 'https:' ||
      u.port ||
      u.username ||
      u.password ||
      u.hash
    ) {
      return false;
    }

    const android =
      u.hostname === 'fcm.googleapis.com' &&
      (
        u.pathname.startsWith('/fcm/send/') ||
        u.pathname.startsWith('/wp/')
      );

    const apple =
      u.hostname.endsWith('.push.apple.com');

    return android || apple;

  } catch {
    return false;
  }
}
  
function message(events,now=Date.now()){
  const future=(Array.isArray(events)?events:[]).filter(e=>upcoming(e,now));
  const body=[];
  if(now<DEPARTURE)body.push('Do odhoda še '+duration(DEPARTURE-now)+'.');
  else if(future.length)body.push('🇯🇵 Uživajte na Japonskem!');
  if(!body.length&&!future.length)return null;
  future.slice(0,3).forEach(e=>{
    const name=String(e.name||'Dogodek').replace(/[\r\n]+/g,' ').slice(0,55);
    body.push(name+': '+remaining(e,now).replace(/^Še /,'še '));
  });
  if(future.length>3)body.push('+'+(future.length-3)+' dogodkov v aplikaciji.');
  return JSON.stringify({title:process.env.TEST_PUSH==='true'?'TEST · Japan Countdown 2027':'🇯🇵 Japan Countdown 2027',body:body.join('\n')});
}
async function main(){
  
const checks = [
  ["VAPID_PUBLIC", VAPID_PUBLIC, /^[A-Za-z0-9_-]{87}$/],
  ["VAPID_PRIVATE", VAPID_PRIVATE, /^[A-Za-z0-9_-]{43}$/],
  ["PUSH_SENDER_TOKEN", PUSH_SENDER_TOKEN, /^[0-9a-f]{64}$/]
];

let invalid = false;

for (const [name, value, pattern] of checks) {
  if (!value) {
    console.error(name + ": MANJKA");
    invalid = true;
  } else if (!pattern.test(value)) {
    console.error(name + ": NAPACNA OBLIKA");
    invalid = true;
  } else {
    console.log(name + ": OK");
  }
}

if (invalid) {
  process.exitCode = 1;
  return;
}

try {
  const crypto = require("node:crypto");
  const ecdh = crypto.createECDH("prime256v1");

  ecdh.setPrivateKey(
    Buffer.from(VAPID_PRIVATE, "base64url")
  );

  if (ecdh.getPublicKey().toString("base64url") !== VAPID_PUBLIC) {
    console.error("VAPID kljuca se ne ujemata.");
    process.exitCode = 1;
    return;
  }

  webpush.setVapidDetails(
    SITE,
    VAPID_PUBLIC,
    VAPID_PRIVATE
  );

  console.log("VAPID kljuca se ujemata.");
  console.log("Povezovanje s Supabase...");

} catch {
  console.error("Napaka pri nastavitvi VAPID.");
  process.exitCode = 1;
  return;
}

  const res=await fetch(SUPABASE_URL+'/rest/v1/rpc/japan_push_digest',{
    method:'POST',
    headers:{apikey:SUPABASE_PUBLIC_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({p_token:PUSH_SENDER_TOKEN}),
    signal:AbortSignal.timeout(20000)
  });
  if(!res.ok)throw Error('Supabase RPC HTTP '+res.status+' – preveri SQL, žeton in dovoljenja.');
  const rows=await res.json();
  if(!Array.isArray(rows))throw Error('Neveljaven odgovor baze.');
  let sent=0,expired=0,skipped=0,failed=0;
  for(const row of rows){
    if(!row.subscription||row.endpoint!==row.subscription.endpoint||!validEndpoint(row.endpoint)){skipped++;continue}
    const payload=message(row.events);
    if(!payload){skipped++;continue}
    try{
      await webpush.sendNotification(row.subscription,payload,{TTL:3600,urgency:'normal',timeout:15000});
      sent++;
    }catch(e){
      if(e.statusCode===404||e.statusCode===410)expired++;
      else {failed++;console.error('Push ni uspel; HTTP status:',Number(e.statusCode)||'ni na voljo')}
    }
  }
  console.log('Najdene prijave:', rows.length,'| sprejeto za dostavo:',sent,'| potekle:',expired,'| preskočene:',skipped,'| neuspele:',failed);
  if(failed||!sent)process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error('Pošiljanje ni uspelo:',e.message?.startsWith('Supabase RPC HTTP')?e.message:'Preveri nastavitve in ključe.');process.exitCode=1});
module.exports={validEndpoint,message};
