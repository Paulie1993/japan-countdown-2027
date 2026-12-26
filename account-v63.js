/* Japan Countdown 2027 — account tools 6.3.
   Uses the existing Supabase client, never a service key. */
(()=>{
'use strict';
const byId=id=>document.getElementById(id);
const account=byId('accountSection'),auth=byId('authSection'),trip=byId('tripSection');
if(!account||!auth||!trip||typeof db==='undefined'||account.dataset.accountV63)return;
account.dataset.accountV63='true';
const APP='https://paulie1993.github.io/japan-countdown-2027/';
const RESET=APP+'reset-password.html';
let active=false;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,cls='secondary')=>{const b=el('button',text,cls);b.type='button';return b};
const style=el('style');
style.textContent='.j63-details{border:1px solid #ffffff20;border-radius:12px;padding:12px;margin:12px 0}.j63-details summary{cursor:pointer;color:#ffb7ce;font-weight:bold}.j63-details form{margin-top:14px}.j63-result{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0}.j63-details input{font-size:16px}.j63-name{font-weight:bold;font-size:18px;margin:5px 0 10px}';
document.head.append(style);
const profile=el('p','','j63-name');
account.insertBefore(profile,byId('userEmail'));
const display=sessionUser=>{
 profile.textContent=String(sessionUser?.user_metadata?.display_name||'').slice(0,60);
};
display(currentUser);
db.auth.onAuthStateChange((_,session)=>{display(session?.user||null);if(!session){for(const f of account.querySelectorAll('form'))f.reset();for(const d of account.querySelectorAll('details'))d.open=false}});
function field(form,label,type,auto,required=true){
 const l=el('label',label),i=document.createElement('input');
 i.type=type;i.required=required;i.autocomplete=auto;i.maxLength=type==='password'?128:254;
 l.append(i);form.append(l);return i;
}
function passwordCheck(a,b){
 if(a!==b)throw Error('Novi gesli se ne ujemata.');
 if(a.length<10||new TextEncoder().encode(a).length>72)throw Error('Uporabi vsaj 10 znakov in največ 72 bajtov.');
}
function section(title,parent=account){
 const d=el('details','','j63-details'),s=el('summary',title),form=el('form'),submit=el('button','Shrani');
 submit.type='submit';const msg=el('p','','muted j63-result');msg.setAttribute('role','status');
 d.append(s,form);parent.append(d);
 return{d,form,submit,msg,finish(fn){
   form.append(submit,msg);
   form.addEventListener('submit',async e=>{
     e.preventDefault();if(active)return;active=true;submit.disabled=true;msg.textContent='Prosim, počakaj …';
     try{const message=await fn();form.reset();msg.textContent=message||'Urejeno.'}
     catch(err){msg.textContent='Napaka: '+(err?.message||'Poskusi znova.')}
     finally{active=false;submit.disabled=false;for(const p of form.querySelectorAll('input[type=password]'))p.value=''}
   });
 }};
}
async function reauth(password){
 const userId=currentUser?.id, email=currentUser?.email;
 if(!email||!userId)throw Error('Najprej se prijavi.');
 const {data,error}=await db.auth.signInWithPassword({email,password});
 if(error||data.user?.id!==userId)throw Error('Ponovna prijava ni uspela. Preveri trenutno geslo.');
 if(currentUser?.id!==userId)throw Error('Račun se je med postopkom spremenil.');
 return userId;
}
{
 const s=section('👤 Spremeni prikazno ime');
 const name=field(s.form,'Prikazno ime','text','nickname');name.maxLength=60;
 s.form.append(el('p','Ime se prikazuje v tvojem profilu.','muted'));
 s.finish(async()=>{
   if(!currentUser)throw Error('Najprej se prijavi.');
   const value=name.value.trim();if(!value)throw Error('Vnesi ime.');
   const {data,error}=await db.auth.updateUser({data:{display_name:value}});
   if(error)throw error;display(data.user);return 'Ime je shranjeno.';
 });
}
{
 const s=section('🔐 Spremeni geslo');
 const old=field(s.form,'Trenutno geslo','password','current-password');
 const a=field(s.form,'Novo geslo (vsaj 10 znakov)','password','new-password');
 const b=field(s.form,'Ponovi novo geslo','password','new-password');
 s.finish(async()=>{
   const before=old.value,after=a.value;passwordCheck(after,b.value);
   if(before===after)throw Error('Izberi drugačno geslo.');
   await reauth(before);
   const {error}=await db.auth.updateUser({password:after,current_password:before});
   if(error)throw error;return 'Geslo je spremenjeno.';
 });
}
{
 const s=section('✉ Spremeni e-poštni naslov');
 const email=field(s.form,'Novi e-poštni naslov','email','email');
 const password=field(s.form,'Trenutno geslo','password','current-password');
 s.form.append(el('p','Potrdi poslano sporočilo. Supabase lahko zahteva potrditev na starem in novem naslovu.','muted'));
 s.finish(async()=>{
   const value=email.value.trim();
   if(value.toLowerCase()===currentUser?.email?.toLowerCase())throw Error('Vnesi drugačen naslov.');
   await reauth(password.value);
   const {error}=await db.auth.updateUser({email:value},{emailRedirectTo:APP});
   if(error)throw error;return 'Zahteva za spremembo je poslana. Preveri e-pošto.';
 });
}
const forgot=button('Pozabljeno geslo');
const resend=button('Ponovno pošlji potrditev računa');
const recoveryMsg=el('p','','muted j63-result');recoveryMsg.setAttribute('role','status');
auth.append(forgot,resend,recoveryMsg);
async function sendMail(mode){
 const input=byId('email');
 if(!input?.reportValidity()||active)return;
 active=true;forgot.disabled=resend.disabled=true;recoveryMsg.textContent='Pošiljam …';
 try{
   const {error}=mode==='reset'
     ?await db.auth.resetPasswordForEmail(input.value.trim(),{redirectTo:RESET})
     :await db.auth.resend({type:'signup',email:input.value.trim(),options:{emailRedirectTo:APP}});
   recoveryMsg.textContent=error?'Zahteve ni bilo mogoče poslati. Preveri naslov ali poskusi pozneje.':
     'Če račun ustreza zahtevi, prejmeš e-poštno sporočilo. Preveri tudi neželeno pošto.';
 }catch{recoveryMsg.textContent='Pošiljanje ni uspelo. Poskusi pozneje.'}
 finally{active=false;forgot.disabled=resend.disabled=false}
}
forgot.onclick=()=>sendMail('reset');resend.onclick=()=>sendMail('resend');
async function server(body){
 const {data,error}=await db.functions.invoke('japan-account-v63',{body});
 if(error){
   let msg='Strežniška funkcija ni dosegljiva ali zahteva ni uspela.';
   try{const data=await error.context?.json();if(typeof data?.message==='string')msg=data.message}catch{}
   throw Error(msg);
 }
 if(data?.ok!==true)throw Error('Strežniška funkcija ni potrdila uspeha.');
}
{
 const s=section('🚪 Zapusti izbrano skupino',trip);
 s.form.append(el('p','Izgubiš dostop do dogodkov skupine. Račun in skupni dogodki ostanejo. Ustanovitelj ne more zapustiti skupine brez prenosa lastništva.','muted'));
 const password=field(s.form,'Trenutno geslo','password','current-password');
 const confirmText=field(s.form,'Vpiši ZAPUSTI','text','off');s.submit.textContent='Zapusti skupino';s.submit.className='danger';
 s.finish(async()=>{
   if(confirmText.value!=='ZAPUSTI'||!currentTrip?.id)throw Error('Izberi skupino in vpiši ZAPUSTI.');
   const id=currentTrip.id;const pw=password.value;
   if(!confirm('Res želiš zapustiti izbrano skupino?'))return 'Preklicano.';
   await server({action:'leave',trip_id:id,password:pw,confirm:'ZAPUSTI'});
   alert('Skupino si zapustil.');location.replace(APP);return 'Skupino si zapustil.';
 });
}
{
 const s=section('🗑 Izbriši moj račun');
 s.form.append(el('p','Trajno izbriše tvoj račun, članstva in naročnine na obvestila. Skupni dogodki ostanejo. Lastnik skupine računa še ne more izbrisati.','muted'));
 const password=field(s.form,'Trenutno geslo','password','current-password');
 const confirmation=field(s.form,'Vpiši IZBRIŠI','text','off');s.submit.textContent='Trajno izbriši račun';s.submit.className='danger';
 s.finish(async()=>{
   if(confirmation.value!=='IZBRIŠI')throw Error('Vpiši IZBRIŠI.');
   if(!confirm('Trajno izbrisati svoj račun? Tega ni mogoče razveljaviti.'))return 'Preklicano.';
   await server({action:'delete',password:password.value,confirm:'IZBRIŠI'});
   try{const reg=await navigator.serviceWorker?.getRegistration();const sub=await reg?.pushManager?.getSubscription();if(sub)await sub.unsubscribe()}catch{}
   try{await db.auth.signOut({scope:'local'})}catch{}
   alert('Račun je izbrisan.');location.replace(APP);return 'Račun je izbrisan.';
 });
}
const footer=document.querySelector('.container footer');if(footer)footer.textContent='🌸 JAPAN COUNTDOWN 2027 · Version 6.3';
})();
