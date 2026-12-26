/* Japan Countdown 2027 – private memories album. Load after travel-v7.js and the v6.4 login gate. */
(()=>{
'use strict';
const page=document.getElementById('j6-memories');
if(!page||typeof db==='undefined'||page.dataset.ready)return;
page.dataset.ready='true';
const MAX=25000000, PAGE=24, EDGE='smart-responder';
const bucket=()=>db.storage.from('memories');
const el=(tag,cls,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n};
const button=(t,cls,fn)=>{const b=el('button',cls,t);b.type='button';b.onclick=fn;return b};
const style=el('style');style.textContent=`
#j6-memories [hidden]{display:none!important}
.j7-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.j7-tile{min-width:0;background:#111d32;border-radius:12px;overflow:hidden;padding:0 0 9px;overflow-wrap:anywhere}
.j7-tile .j7-media{display:block;width:100%;margin:0 0 8px;padding:0;aspect-ratio:4/3;overflow:hidden;background:#354761;color:#ffb7ce;border-radius:0;font-size:26px}
.j7-media img{width:100%;height:100%;display:block;object-fit:cover}
.j7-tile h3,.j7-tile p{margin:5px 9px;font-size:12px}
.j7-tile h3{font-size:14px;color:#ffb7ce}
.j7-tile .j7-delete{width:calc(100% - 18px);margin:7px 9px 0;padding:8px;font-size:12px}
.j7-filters{display:flex;gap:7px;flex-wrap:wrap}
.j7-filters button{width:auto;flex:1;margin:0 0 9px;font-size:12px;padding:9px}
.j7-filters button[aria-pressed=true]{background:#ffb7ce;color:#111d32}
.j7-dialog{width:min(94vw,630px);max-height:92dvh;background:#111d32;color:white;border:1px solid #43516a;border-radius:16px;padding:14px;overflow:auto}
.j7-dialog::backdrop{background:#000c}
.j7-dialog img,.j7-dialog video{display:block;margin:auto;max-height:65vh;max-width:100%;width:auto;object-fit:contain}
.j7-dialog p{white-space:pre-wrap;overflow-wrap:anywhere}
.j7-form label{margin:8px 0 5px}
.j7-msg{white-space:pre-wrap;min-height:1em}
.j7-form input[type=file]{font-size:13px}
`;document.head.append(style);
const card=el('section','card');
const head=el('h2','', '📸 Naši spomini');
const group=el('p','muted');const msg=el('p','muted j7-msg');msg.setAttribute('role','status');
const add=button('＋ Dodaj fotografijo ali video','',()=>{form.hidden=!form.hidden;add.textContent=form.hidden?'＋ Dodaj fotografijo ali video':'Zapri obrazec'});
const form=el('form','j7-form');form.hidden=true;
const field=(label,tag,type,max)=>{const l=el('label','',label),n=el(tag);if(type)n.type=type;if(max)n.maxLength=max;l.append(n);form.append(l);return n};
const file=field('Izberi fotografijo ali video','input','file');file.accept='image/*,video/mp4,video/webm,video/quicktime';
const camera=field('Ali posnemi novo fotografijo','input','file');camera.accept='image/*';camera.setAttribute('capture','environment');
file.onchange=()=>{if(file.files.length)camera.value=''};
camera.onchange=()=>{if(camera.files.length)file.value=''};
const title=field('Naslov','input','text',120);title.placeholder='Npr. Prvi večer v Osaki';
const city=field('Mesto ali lokacija','input','text',100);city.placeholder='Osaka, Kyoto, Kanazawa, Tokyo …';
const date=field('Datum spomina','input','date');
const desc=field('Opis','textarea','',1000);
const info=el('p','muted','Fotografije zmanjšamo na telefonu. Videi: do 25 MB na datoteko. Podprti formati so JPEG, PNG, WebP, MP4, WebM in MOV; predvajanje je odvisno od telefona.');
const submit=el('button','','Naloži spomin');submit.type='submit';form.append(info,submit);
const filters=el('div','j7-filters'),grid=el('div','j7-grid'),stats=el('p','muted');
let filter='', rows=[], offset=0, generation=0, active='', userId='', busy=false, loading=false, allCount=0, dialogGeneration=0;
const filterButtons=[];
for(const [v,t] of [['','Vse'],['image','Fotografije'],['video','Videi']]){
  const b=button(t,'secondary',()=>{filter=v;filterButtons.forEach(([k,x])=>x.setAttribute('aria-pressed',String(k===v)));load(true)});
  b.setAttribute('aria-pressed',String(v===''));filterButtons.push([v,b]);filters.append(b);
}
const cityFilter=el('input');cityFilter.placeholder='Filtriraj po mestu';cityFilter.setAttribute('aria-label','Filtriraj po mestu');
let filterTimer;cityFilter.oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(()=>load(true),350)};
const refresh=button('↻ Osveži album','secondary',()=>load(true));
const more=button('Naloži več','secondary',()=>load(false));more.hidden=true;
card.append(head,group,add,form,filters,cityFilter,refresh,msg,stats,grid,more);page.append(card);
const dialog=el('dialog','j7-dialog');
const mediaArea=el('div'),dialogTitle=el('h2'),dialogText=el('p','muted'),dialogMsg=el('p','muted');
const close=button('Zapri','secondary',()=>dialog.close());
const download=button('Prenesi datoteko','secondary',()=>{});
dialog.append(dialogTitle,mediaArea,dialogText,dialogMsg,download,close);page.append(dialog);
function clearMedia(){
  ++dialogGeneration;
  for(const n of mediaArea.querySelectorAll('video')){n.pause();n.removeAttribute('src');n.load()}
  mediaArea.replaceChildren();dialogTitle.textContent='';dialogText.textContent='';dialogMsg.textContent='';download.onclick=null;download.disabled=false;
}
dialog.addEventListener('close',clearMedia);
function hideDialog(){if(dialog.open)dialog.close();clearMedia()}
function say(t){msg.textContent=t||''}
function scope(){
  if(document.documentElement.dataset.japanAuth!=='signed-in')return '';
  return typeof currentTrip!=='undefined'&&typeof currentUser!=='undefined'&&currentTrip?.id&&currentUser?.id?currentTrip.id:'';
}
function reset(){
  ++generation;loading=false;rows=[];offset=0;allCount=0;grid.replaceChildren();stats.textContent='';more.hidden=true;hideDialog();
}
function sync(force=false){
  const next=scope(),uid=next?currentUser.id:'';
  if(next!==active||uid!==userId){
    reset();active=next;userId=uid;form.reset();form.hidden=true;add.textContent='＋ Dodaj fotografijo ali video';say('');
  }
  group.textContent=next?currentTrip.name:'Najprej ustvari skupino ali se ji pridruži v Nastavitvah.';
  for(const n of [add,filters,cityFilter,refresh])n.hidden=!next;
  submit.disabled=busy||!next;
  if(!next){form.hidden=true;return}
  if(!page.hidden&&force)load(true);
}
function isCurrent(g,trip,uid){return g===generation&&trip===scope()&&uid===userId&&!page.hidden}
async function load(clear){
  const trip=scope();if(!trip||page.hidden)return;
  if(clear){reset();say('Nalaganje albuma …')}
  else if(loading)return;
  const g=generation,uid=userId;
  loading=true;more.disabled=true;
  try{
    let q=db.from('memories').select('*',{count:'exact'}).eq('trip_id',trip);
    if(filter)q=q.eq('media_type',filter);
    const location=cityFilter.value.trim().slice(0,100);
    if(location)q=q.ilike('city','%'+location+'%');
    const {data,error,count}=await q.order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+PAGE-1);
    if(!isCurrent(g,trip,uid))return;
    if(error)throw error;
    const batch=data||[];offset+=batch.length;rows.push(...batch);allCount=count??offset;
    for(const row of batch)render(row,g,trip,uid);
    stats.textContent=rows.length+' / '+allCount+' objav · '+(rows.reduce((s,r)=>s+Number(r.file_size||0),0)/1e6).toFixed(1)+' MB prikazanih objav';
    more.hidden=offset>=allCount||batch.length<PAGE;
    say(rows.length?'':'Še ni spominov v tem izboru.');
  }catch{if(isCurrent(g,trip,uid))say('Albuma ni bilo mogoče naložiti. Poskusi ponovno.')}
  finally{if(g===generation){loading=false;more.disabled=false}}
}
function render(row,g,trip,uid){
  const tile=el('article','j7-tile');
  const cover=button(row.media_type==='video'?'▶':'📷','j7-media',()=>open(row));
  cover.setAttribute('aria-label','Odpri '+row.title);
  if(row.media_type==='image'){
    const img=el('img');img.alt=row.title;img.loading='lazy';img.referrerPolicy='no-referrer';
    bucket().createSignedUrl(row.object_path,180).then(({data,error})=>{
      if(!error&&data?.signedUrl&&isCurrent(g,trip,uid)){cover.replaceChildren(img);img.src=data.signedUrl;img.onerror=()=>{cover.textContent='📷'}}
    }).catch(()=>{});
  }
  tile.append(cover,el('h3','',row.title),el('p','muted',[row.city,row.memory_date].filter(Boolean).join(' · ')),el('p','muted',row.author_name));
  if (
    row.created_by === uid ||
    currentTrip?.created_by === uid
) {
    tile.append(button('Izbriši','danger j7-delete',async()=>{
      if(!confirm('Trajno izbrišem ta spomin iz skupnega albuma?'))return;
      try{await invoke({action:'delete',id:row.id});if(scope()===trip)await load(true);say('Spomin je izbrisan.')}
      catch(e){say('Napaka: '+e.message)}
    }));
  }
  grid.append(tile);
}
async function open(row){
  const trip=scope(),uid=userId;
  if(!trip||row.trip_id!==trip)return;
  if(dialog.open)dialog.close();clearMedia();const g=++dialogGeneration;
  dialogTitle.textContent=row.title;
  dialogText.textContent=[row.author_name,row.city,row.memory_date,row.description].filter(Boolean).join('\n');
  dialogMsg.textContent='Nalaganje …';
  if(typeof dialog.showModal!=='function'){say('Tvoj brskalnik ne podpira pregleda albuma. Posodobi brskalnik.');return}
  dialog.showModal();
  const valid=()=>g===dialogGeneration&&dialog.open&&scope()===trip&&userId===uid;
  download.onclick=async()=>{
    download.disabled=true;dialogMsg.textContent='Pripravljam prenos …';
    try{
      const {data,error}=await bucket().createSignedUrl(row.object_path,90,{download:true});
      if(error||!data?.signedUrl)throw Error();
      if(valid()){const a=el('a');a.href=data.signedUrl;a.rel='noreferrer';a.download='';document.body.append(a);a.click();a.remove();dialogMsg.textContent='Prenos je zahtevan.'}
    }catch{if(valid())dialogMsg.textContent='Prenos ni uspel.'}
    finally{if(valid())download.disabled=false}
  };
  try{
    const {data,error}=await bucket().createSignedUrl(row.object_path,600);
    if(error||!data?.signedUrl)throw Error();
    if(!valid())return;
    const n=el(row.media_type==='video'?'video':'img');n.referrerPolicy='no-referrer';
    if(row.media_type==='video'){n.controls=true;n.playsInline=true;n.preload='metadata'}else n.alt=row.title;
    n.onerror=()=>{if(valid())dialogMsg.textContent='Datoteke ni mogoče prikazati. Poskusi jo prenesti ali ponovno odpri.'};
    n.src=data.signedUrl;mediaArea.append(n);dialogMsg.textContent='';
  }catch{if(valid())dialogMsg.textContent='Datoteke ni bilo mogoče odpreti.'}
}
async function invoke(body){
  const {data,error}=await db.functions.invoke(EDGE,{body});
  if(error){
    let m='Strežniška zahteva ni uspela.';
    try{const x=await error.context?.json();if(typeof x?.message==='string')m=x.message}catch{}
    throw Error(m);
  }
  if(!data?.ok)throw Error(data?.message||'Zahteva ni uspela.');
  return data;
}
async function compress(f){
  // Decode if supported. Re-encode as JPEG to reduce dimensions and strip metadata.
  let img, objectUrl;
  try{
    if(typeof createImageBitmap==='function'){try{img=await createImageBitmap(f)}catch{}}
    if(!img){objectUrl=URL.createObjectURL(f);img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=objectUrl})}
    const w=img.width||img.naturalWidth,h=img.height||img.naturalHeight;
    if(!w||!h)throw Error();
    const scale=Math.min(1,1600/Math.max(w,h)),canvas=el('canvas');
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.78));
    if(!blob?.size)throw Error();
    return new File([blob],'photo.jpg',{type:'image/jpeg'});
  }catch{throw Error('Fotografije ni mogoče pretvoriti. Izberi JPEG, PNG ali WebP.')}
  finally{if(img?.close)img.close();if(objectUrl)URL.revokeObjectURL(objectUrl)}
}
form.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const trip=scope(),uid=userId,selected=file.files[0]||camera.files[0];
  if(!trip||!selected){say('Izberi fotografijo ali video.');return}
  busy=true;submit.disabled=true;
  try{
    let f=selected;
    if(f.type.startsWith('image/')||/\.(heic|heif|jpg|jpeg|png|webp)$/i.test(f.name)){
      if(f.size>50_000_000)throw Error('Fotografija je prevelika za obdelavo na telefonu.');
      say('Pripravljam fotografijo …');f=await compress(f);
    }
    if(!['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'].includes(f.type))throw Error('Nepodprta oblika videa. Izberi MP4, WebM ali MOV.');
    if(f.size>MAX)throw Error('Video je večji od 25 MB. Skrajšaj ali stisni ga pred nalaganjem.');
    if(scope()!==trip||userId!==uid)throw Error('Skupina se je spremenila.');
    const data=new FormData();
    for(const [k,v] of Object.entries({trip_id:trip,title:title.value,city:city.value,memory_date:date.value,description:desc.value}))data.append(k,v);
    data.append('file',f);say('Nalaganje … ne zapri aplikacije.');
    await invoke(data);
    if(scope()===trip&&userId===uid){form.reset();form.hidden=true;add.textContent='＋ Dodaj fotografijo ali video';await load(true);say('Spomin je shranjen.')}
  }catch(e){if(scope()===trip&&userId===uid)say('Napaka: '+e.message)}
  finally{busy=false;submit.disabled=!scope()}
};
const watcher=new MutationObserver(records=>{
  if(records.some(r=>r.target===page)){
    if(page.hidden){reset();say('')}else sync(true);
  }else if(records.some(r=>r.target===document.documentElement))sync(!page.hidden);
  else sync(!page.hidden);
});
watcher.observe(page,{attributes:true,attributeFilter:['hidden']});
watcher.observe(document.documentElement,{attributes:true,attributeFilter:['data-japan-auth']});
const ts=document.getElementById('tripSection');if(ts)watcher.observe(ts,{attributes:true,attributeFilter:['class']});
const tsSelect=document.getElementById('tripSelect');if(tsSelect){watcher.observe(tsSelect,{childList:true});tsSelect.addEventListener('change',()=>setTimeout(()=>sync(!page.hidden),0))}
db.auth.onAuthStateChange((_,session)=>{if(!session){reset();active='';userId='';form.reset();form.hidden=true;say('')}});
const footer=document.querySelector('footer');if(footer)footer.textContent='🌸 JAPAN COUNTDOWN 2027 · Version 7.0';
sync(!page.hidden);
})();
