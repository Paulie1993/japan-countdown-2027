/* Japan Countdown 2027 v6.1. Uses the existing v5 interface and keeps push subscriptions. */
(()=>{
'use strict';
if(window.JapanTravelV6)return;
const get=id=>document.getElementById(id);
const container=document.querySelector('.container');
const hero=document.querySelector('.hero');
const offline=document.body.dataset.offline==='true';
const mainCountdown=get('days')?.closest('section');
const clocks=document.querySelector('.j5-clocks');
if(!container||!hero||!mainCountdown||!clocks){
  console.warn('Japan v6: manjkajo elementi domačega zaslona.');
  return;
}
if(!offline&&(!get('eventFormSection')||!get('eventsSection')||!get('tripSection')||
  !get('authSection')||!get('accountSection')||!get('tripSetup')||
  typeof editEvent!=='function'||typeof resetForm!=='function')){
  console.warn('Japan v6: manjkajo deli obstoječega vmesnika.');
  return;
}
window.JapanTravelV6=true;

function el(tag,cls,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
}
function button(text,cls,fn){
  const b=el('button',cls,text);
  b.type='button';b.addEventListener('click',fn);
  return b;
}
const css=el('style');
css.textContent=`
  .j6-nav{display:grid;grid-template-columns:repeat(${offline?5:6},minmax(0,1fr));gap:4px;
    position:sticky;top:0;z-index:25;background:#111d32eF;backdrop-filter:blur(8px);
    border:1px solid #ffffff16;border-radius:16px;padding:5px;margin:0 0 15px}
  .j6-nav .j6-nav-button{width:100%;margin:0;padding:8px 1px;display:flex;
    flex-direction:column;align-items:center;justify-content:center;gap:4px;
    min-width:0;min-height:53px;border-radius:10px;background:transparent;color:#aab8cd;
    font:600 9px/1.1 system-ui,sans-serif}
  .j6-nav-icon{font-size:21px;line-height:1.15}
  .j6-nav .j6-nav-button[aria-current=page]{background:#ffb7ce;color:#111d32}
  .j6-nav-button:focus-visible,.j6-chip:focus-visible{outline:2px solid #ffffff;outline-offset:1px}
  .j6-page[hidden],.j6-form-wrap[hidden],.j6-action-row[hidden],.j6-empty[hidden],.j6-manual[hidden]{display:none!important}
  .j6-page>.card:first-child{margin-top:0}
  .j6-page .hero{margin:0}
  .j6-page .j5-clocks{margin-bottom:18px}
  .j6-page .j6-action-row{margin-bottom:12px}
  .j6-section-title{color:#ffb7ce;margin:5px 0 13px;font-size:20px}
  .j6-chipbar{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
  .j6-chipbar .j6-chip{width:auto;margin:0;padding:9px 10px;border-radius:11px;
    font-size:12px;background:#354761;color:#ffffff}
  .j6-chipbar .j6-chip[aria-pressed=true]{background:#ffb7ce;color:#111d32}
  .j6-phrase{background:#111d32;border:1px solid #ffffff12;border-radius:13px;
    padding:13px;margin:0 0 10px;overflow-wrap:anywhere}
  .j6-phrase .j6-japanese{font-size:20px;line-height:1.6;color:#ffb7ce;margin:6px 0;
    font-family:system-ui,'Noto Sans CJK JP','Noto Sans JP',sans-serif}
  .j6-phrase .j6-romaji{font-size:13px;color:#b9c9de;line-height:1.45}
  .j6-phrase .j6-copy{width:auto;font-size:12px;padding:8px 12px;margin:10px 0 0}
  .j6-phrase-status{min-height:1em;font-size:12px;color:#aab8cd}
  .j6-result{background:#111d32;border:1px solid #ffffff16;border-radius:15px;
    padding:18px 13px;margin:4px 0 15px;overflow-wrap:anywhere}
  .j6-result .j6-amount{font-size:clamp(28px,8vw,42px);font-weight:bold;line-height:1.25;color:#ffb7ce;font-variant-numeric:tabular-nums}
  .j6-input-row{display:flex;gap:8px;align-items:center}
  .j6-input-row input{min-width:0;flex:1}
  .j6-input-row button{width:auto;flex-shrink:0;margin:0 0 12px;padding:13px 10px}
  .j6-page p.muted{overflow-wrap:anywhere}
  #status:empty{display:none}
  .j6-page footer{padding-bottom:10px}
  .j61-next[hidden],.j61-next [hidden]{display:none!important}
  .j61-next{background:#1d2c44;border:1px solid #ffffff20;border-radius:20px;padding:17px;margin:0 0 16px}
  .j61-next h2{color:#ffb7ce;font-size:17px;margin:0 0 12px}
  .j61-next-name{font-size:20px;font-weight:700;line-height:1.35;overflow-wrap:anywhere}
  .j61-next-detail,.j61-next-location,.j61-next-note{font-size:13px;color:#b9c9de;line-height:1.45;margin:6px 0;overflow-wrap:anywhere}
  .j61-next-remaining{font-size:clamp(20px,5.7vw,28px);font-weight:750;color:#ffb7ce;margin:12px 0;font-variant-numeric:tabular-nums}
  .j61-next .j61-open{margin:12px 0 0}
  @media(min-width:480px){.j6-nav .j6-nav-button{font-size:12px}}
`;
document.head.append(css);

const keys=[
  ['home','⌂','Domov'],['events','🗓','Dogodki'],['phrases','あ','Fraznik'],
  ['currency','¥','EUR–JPY'],['settings','⚙','Nastavitve']
];
if(!offline)keys.splice(4,0,['memories','📷','Spomini']);
const nav=el('nav','j6-nav');nav.setAttribute('aria-label','Glavni meni');
const pages=new Map(),navButtons=new Map();
for(const [id,icon,label] of keys){
  const page=el('div','j6-page');page.id='j6-'+id;
  page.hidden=id!=='home';
  page.setAttribute('aria-label',label);
  pages.set(id,page);
  const b=button('', 'j6-nav-button',()=>navigate(id,true));
  b.append(el('span','j6-nav-icon',icon),el('span','',label));
  b.setAttribute('aria-controls',page.id);
  if(id==='home')b.setAttribute('aria-current','page');
  navButtons.set(id,b);nav.append(b);
}
const status=get('status');
container.prepend(nav);
if(status)nav.after(status);
for(const page of pages.values())container.append(page);
pages.get('home').append(hero,mainCountdown,clocks);
const offlineNotice=get('offlineNotice');
if(offlineNotice)pages.get('home').append(offlineNotice);

let refreshRate=()=>{};
let screen='home';
function navigate(id,remember=false){
  if(!pages.has(id))id='home';
  const changed=screen!==id;
  screen=id;
  for(const [key,page] of pages){
    page.hidden=key!==id;
    const b=navButtons.get(key);
    if(key===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  }
  if(changed){
    if(status)status.textContent='';
    if(remember){
      try{history.pushState({...history.state,japanV6Screen:id},'',location.href)}catch{}
      window.scrollTo(0,0);
    }
  }
  if(id==='currency')refreshRate(false);
}
try{
  history.replaceState({...history.state,japanV6Screen:'home'},'',location.href);
  window.addEventListener('popstate',e=>navigate(e.state?.japanV6Screen||'home'));
}catch{}

function offlineCard(title,info){
  const card=el('section','card');
  card.append(el('h2','',title),el('p','muted',info),
    button('Poskusi znova','secondary',()=>{location.href=new URL('./',location.href).href}));
  return card;
}
if(offline){
  pages.get('events').append(offlineCard('Dogodki','Za ogled in urejanje skupnih dogodkov potrebuješ internetno povezavo.'));
  pages.get('settings').append(offlineCard('Nastavitve','Uporabniški račun, povabila in skupinska obvestila so na voljo v spletni različici.'));
}else{
  const formSection=get('eventFormSection'),eventsSection=get('eventsSection');
  const account=get('accountSection'),auth=get('authSection'),tripSetup=get('tripSetup'),tripSection=get('tripSection');
  // Move, rather than recreate, existing sections; all listeners and form values survive.
  const settings=pages.get('settings');
  settings.append(auth,account,tripSetup,tripSection);
  const eventsPage=pages.get('events');
  const heading=el('h2','j6-section-title','Dogodki');
  const addRow=el('div','j6-action-row');
  const formWrap=el('div','j6-form-wrap');formWrap.hidden=true;
  const empty=el('section','card j6-empty');
  const emptyText=el('p','muted','Najprej se prijavi in izberi potovalno skupino.');
  empty.append(emptyText,button('Odpri nastavitve','secondary',()=>navigate('settings',true)));
  const addButton=button('＋ Dodaj dogodek','',()=>{
    if(formWrap.hidden){resetForm();formWrap.hidden=false;closeButton.hidden=false}
    else resetForm();
    updateAdd();
  });
  const closeButton=button('Zapri obrazec','secondary',()=>resetForm());
  closeButton.hidden=true;
  addRow.append(addButton);
  formWrap.append(formSection,closeButton);
  eventsPage.append(heading,addRow,formWrap,eventsSection,empty);
  function updateAdd(){
    addButton.textContent=formWrap.hidden?'＋ Dodaj dogodek':'Zapri obrazec';
  }
  function updateAvailability(){
    const available=!eventsSection.classList.contains('hidden')&&!formSection.classList.contains('hidden');
    addRow.hidden=!available;empty.hidden=available;
    if(!available){formWrap.hidden=true;closeButton.hidden=true;updateAdd()}
    emptyText.textContent=auth.classList.contains('hidden')
      ?'Najprej ustvari skupino ali se pridruži s kodo v nastavitvah.'
      :'Najprej se prijavi v nastavitvah.';
  }
  const originalReset=resetForm;
  resetForm=function(){
    originalReset();
    formWrap.hidden=true;closeButton.hidden=true;updateAdd();
  };
  if(get('cancelEditBtn'))get('cancelEditBtn').onclick=resetForm;
  const originalEdit=editEvent;
  editEvent=function(event){
    navigate('events',true);
    formWrap.hidden=false;closeButton.hidden=false;updateAdd();
    originalEdit(event);
  };
  const observer=new MutationObserver(updateAvailability);
  for(const node of [auth,formSection,eventsSection])observer.observe(node,{attributes:true,attributeFilter:['class']});
  updateAvailability();
}
// Next event: use the same time-zone rules as the existing v5 event countdown.
if(!offline && window.JapanCountdown &&
    typeof renderEvents==='function' && typeof events!=='undefined'){
  const api=window.JapanCountdown;
  const zoneNames={'Europe/Ljubljana':'Slovenija','Europe/Helsinki':'Finska','Asia/Tokyo':'Japonska'};
  const typeIcons={flight:'✈️',train:'🚄',hotel:'🏨',attraction:'🎢',temple:'⛩️',restaurant:'🍜'};
  const card=el('section','j61-next');
  card.id='j61-next-event';card.hidden=true;
  const heading=el('h2','','Naslednji dogodek');
  const name=el('div','j61-next-name');
  const detail=el('p','j61-next-detail');
  const place=el('p','j61-next-location');
  const remaining=el('div','j61-next-remaining');
  const note=el('p','j61-next-note');
  const open=button('Odpri dogodke','secondary j61-open',()=>navigate('events',true));
  card.append(heading,name,detail,place,remaining,note,open);
  clocks.after(card);

  function chooseNext(now){
    const candidates=[];
    for(const event of Array.isArray(events)?events:[]){
      if(!event || (event.trip_id && event.trip_id!==currentTrip.id) || !api.upcoming(event,now))continue;
      const exact=api.exactTime(event);
      // A date-only event is possible any time on its date. Order it by the
      // start of that date and clearly label the uncertain chronological order.
      const zone=api.ZONES.includes(event.event_timezone)?event.event_timezone:'Europe/Ljubljana';
      const earliest=exact===null?api.exactTime({...event,event_time:'00:00:00',event_timezone:zone}):exact;
      if(earliest===null)continue;
      candidates.push({event,exact,earliest});
    }
    candidates.sort((a,b)=>a.earliest-b.earliest ||
      Number(a.exact===null)-Number(b.exact===null) ||
      String(a.event.id||'').localeCompare(String(b.event.id||'')));
    return candidates[0]||null;
  }
  const shortDate=new Intl.DateTimeFormat('sl-SI',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  function updateNext(){
    const visible=currentTrip?.id &&
      (typeof currentUser==='undefined'||currentUser?.id) &&
      !get('eventsSection').classList.contains('hidden') &&
      get('authSection').classList.contains('hidden');
    if(!visible){card.hidden=true;name.textContent='';detail.textContent='';place.textContent='';remaining.textContent='';note.textContent='';return}
    const now=Date.now(),next=chooseNext(now);
    card.hidden=false;
    heading.textContent=next?.exact===null?'Naslednji dogodek (okvirno)':'Naslednji dogodek';
    name.textContent=next?(typeIcons[next.event.event_type]||'📍')+' '+next.event.name:'Ni več prihajajočih dogodkov.';
    for(const item of [detail,place,remaining,note]){item.hidden=true;item.textContent=''}
    if(!next)return;
    const event=next.event;
    detail.hidden=false;
    detail.textContent=shortDate.format(new Date(event.event_date+'T12:00:00Z'))+
      (event.event_time?' · '+event.event_time.slice(0,5):'')+
      (zoneNames[event.event_timezone]?' · '+zoneNames[event.event_timezone]:'');
    if(event.location){place.hidden=false;place.textContent='📍 '+event.location}
    remaining.hidden=false;
    remaining.textContent=api.remaining(event,now);
    if(next.exact===null){
      note.hidden=false;note.textContent='Vrstni red je okviren. Za natančno odštevanje določi uro in časovni pas.';
    }
  }
  const originalRender=renderEvents;
  renderEvents=function(...args){
    const result=originalRender.apply(this,args);
    updateNext();
    return result;
  };
  const nextObserver=new MutationObserver(updateNext);
  for(const node of [get('eventsSection'),get('authSection'),get('tripSection')])
    nextObserver.observe(node,{attributes:true,attributeFilter:['class']});
  updateNext();
  setInterval(updateNext,10000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateNext()});
}
const footer=document.querySelector('.container footer');
if(footer){footer.textContent='🌸 JAPAN COUNTDOWN 2027 · Version 6.1';pages.get('settings').append(footer)}

const PHRASES=[
 ['Osnove','Dober dan','こんにちは','Konnichiwa'],
 ['Osnove','Dobro jutro','おはようございます','Ohayō gozaimasu'],
 ['Osnove','Dober večer','こんばんは','Konbanwa'],
 ['Osnove','Hvala lepa','ありがとうございます','Arigatō gozaimasu'],
 ['Osnove','Oprostite / prosim za pozornost','すみません','Sumimasen'],
 ['Osnove','Prosim (za uslugo)','お願いします','Onegaishimasu'],
 ['Osnove','Da','はい','Hai'],
 ['Osnove','Ne, hvala','いいえ、結構です','Iie, kekkō desu'],
 ['Osnove','Ne razumem','わかりません','Wakarimasen'],
 ['Osnove','Ali govorite angleško?','英語を話せますか？','Eigo o hanasemasu ka?'],
 ['Osnove','Prosim, govorite počasneje.','もう少しゆっくり話してください。','Mō sukoshi yukkuri hanashite kudasai.'],
 ['Osnove','Kje je stranišče?','トイレはどこですか？','Toire wa doko desu ka?'],
 ['Prevoz','Kje je železniška postaja?','駅はどこですか？','Eki wa doko desu ka?'],
 ['Prevoz','Kje je peron?','ホームはどこですか？','Hōmu wa doko desu ka?'],
 ['Prevoz','Ali ta vlak pelje do …?','この電車は…に行きますか？','Kono densha wa … ni ikimasu ka?'],
 ['Prevoz','Na katerem peronu je vlak za …?','…行きの電車は何番ホームですか？','… iki no densha wa nanban hōmu desu ka?'],
 ['Prevoz','Pet vozovnic, prosim.','切符を5枚お願いします。','Kippu o go-mai onegaishimasu.'],
 ['Prevoz','Ali lahko uporabim kartico Suica?','Suicaは使えますか？','Suica wa tsukaemasu ka?'],
 ['Prevoz','Kje lahko kupim vozovnico za shinkansen?','新幹線の切符はどこで買えますか？','Shinkansen no kippu wa doko de kaemasu ka?'],
 ['Prevoz','Kje je izhod?','出口はどこですか？','Deguchi wa doko desu ka?'],
 ['Prevoz','Ali lahko tukaj shranim prtljago?','ここに荷物を預けられますか？','Koko ni nimotsu o azukeraremasu ka?'],
 ['Restavracije','Miza za pet oseb, prosim.','5人です。','Go-nin desu.'],
 ['Restavracije','Ali imate angleški meni?','英語のメニューはありますか？','Eigo no menyū wa arimasu ka?'],
 ['Restavracije','Tole, prosim.','これをお願いします。','Kore o onegaishimasu.'],
 ['Restavracije','Vodo, prosim.','お水をお願いします。','Omizu o onegaishimasu.'],
 ['Restavracije','Kaj priporočate?','おすすめは何ですか？','Osusume wa nan desu ka?'],
 ['Restavracije','Ni preveč pekoče, prosim.','あまり辛くしないでください。','Amari karaku shinaide kudasai.'],
 ['Restavracije','Ali ta jed vsebuje meso?','この料理に肉は入っていますか？','Kono ryōri ni niku wa haitte imasu ka?'],
 ['Restavracije','Alergičen/alergična sem na …','…にアレルギーがあります。','… ni arerugī ga arimasu.'],
 ['Restavracije','Račun, prosim.','お会計をお願いします。','Okaikei o onegaishimasu.'],
 ['Restavracije','Ali lahko plačamo ločeno?','別々に払えますか？','Betsubetsu ni haraemasu ka?'],
 ['Restavracije','Bilo je zelo okusno!','とてもおいしかったです。','Totemo oishikatta desu.'],
 ['Hoteli','Imam rezervacijo.','予約しています。','Yoyaku shite imasu.'],
 ['Hoteli','Rezervacija je na ime …','…という名前で予約しています。','… to iu namae de yoyaku shite imasu.'],
 ['Hoteli','Kdaj je prijava v hotel?','チェックインは何時からですか？','Chekku-in wa nanji kara desu ka?'],
 ['Hoteli','Kdaj je odjava?','チェックアウトは何時ですか？','Chekku-auto wa nanji desu ka?'],
 ['Hoteli','Ali lahko pustim prtljago tukaj?','荷物を預かってもらえますか？','Nimotsu o azukatte moraemasu ka?'],
 ['Hoteli','Kakšno je geslo za Wi-Fi?','Wi-Fiのパスワードは何ですか？','Waifai no pasuwādo wa nan desu ka?'],
 ['Hoteli','Ali je zajtrk vključen?','朝食は含まれていますか？','Chōshoku wa fukumarete imasu ka?'],
 ['Trgovine','Koliko stane to?','これはいくらですか？','Kore wa ikura desu ka?'],
 ['Trgovine','Ali lahko plačam s kartico?','カードで払えますか？','Kādo de haraemasu ka?'],
 ['Trgovine','Ali lahko dobim račun?','レシートをお願いします。','Reshīto o onegaishimasu.'],
 ['Trgovine','Ali je mogoč nakup brez davka?','免税できますか？','Menzei dekimasu ka?'],
 ['Trgovine','Ali lahko to pomerim?','試着してもいいですか？','Shichaku shite mo ii desu ka?'],
 ['Trgovine','Samo gledam, hvala.','見ているだけです。','Mite iru dake desu.'],
 ['Trgovine','Vrečko, prosim.','袋をお願いします。','Fukuro o onegaishimasu.'],
 ['Pomoč','Prosim, pomagajte mi.','助けてください。','Tasukete kudasai.'],
 ['Pomoč','Izgubil sem se.','道に迷いました。','Michi ni mayoimashita.'],
 ['Pomoč','Izgubil sem potni list.','パスポートをなくしました。','Pasupōto o nakushimashita.'],
 ['Pomoč','Kje je bolnišnica?','病院はどこですか？','Byōin wa doko desu ka?'],
 ['Pomoč','Potrebujem zdravnika.','医者が必要です。','Isha ga hitsuyō desu.'],
 ['Pomoč','Pokličite reševalce, prosim.','救急車を呼んでください。','Kyūkyūsha o yonde kudasai.'],
 ['Pomoč','Pokličite policijo, prosim.','警察を呼んでください。','Keisatsu o yonde kudasai.'],
 ['Pomoč','Ali lahko pokličete taksi?','タクシーを呼んでもらえますか？','Takushī o yonde moraemasu ka?']
];
const phraseCard=el('section','card');
phraseCard.append(el('h2','','Japonski fraznik'));
const search=el('input');search.type='search';search.placeholder='Išči frazo, npr. račun, vlak …';search.setAttribute('aria-label','Išči frazo');
const categories=['Vse','Osnove','Prevoz','Restavracije','Hoteli','Trgovine','Pomoč'];
const chips=el('div','j6-chipbar');chips.setAttribute('role','group');chips.setAttribute('aria-label','Kategorije fraz');
const items=el('div');let category='Vse';
const normalize=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
function renderPhrases(){
  const q=normalize(search.value.trim());
  items.replaceChildren();
  for(const b of chips.children)b.setAttribute('aria-pressed',String(b.dataset.category===category));
  const result=PHRASES.filter(p=>(category==='Vse'||p[0]===category)&&(!q||normalize(p.join(' ')).includes(q)));
  for(const [,sl,jp,romaji] of result){
    const row=el('article','j6-phrase');
    const meaning=el('strong','',sl),japanese=el('div','j6-japanese',jp),reading=el('div','j6-romaji',romaji);
    japanese.lang='ja';reading.lang='ja-Latn';
    const feedback=el('div','j6-phrase-status');feedback.setAttribute('role','status');
    const copy=button('Kopiraj japonski zapis','secondary j6-copy',async()=>{
      try{await navigator.clipboard.writeText(jp);feedback.textContent='Kopirano.'}
      catch{feedback.textContent='Za kopiranje označi japonski zapis z dolgim pritiskom.'}
    });
    row.append(meaning,japanese,reading,copy,feedback);items.append(row);
  }
  if(!result.length)items.append(el('p','muted','Ni zadetkov. Poskusi drugo besedo ali kategorijo.'));
}
for(const name of categories){
  const b=button(name,'j6-chip',()=>{category=name;renderPhrases()});
  b.dataset.category=name;chips.append(b);
}
search.addEventListener('input',renderPhrases);
phraseCard.append(search,chips,items);
pages.get('phrases').append(phraseCard);
renderPhrases();

const RATE_URL='https://api.frankfurter.dev/v2/rate/eur/jpy';
const STORAGE='japan-countdown-v6-reference-rate';
const validRate=v=>Number.isFinite(v)&&v>0&&v<100000;
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
function readRate(){
  try{
    const x=JSON.parse(localStorage.getItem(STORAGE)||'null');
    return x&&validRate(x.rate)&&validDate(x.date)&&Number.isFinite(x.fetchedAt)?x:null;
  }catch{return null}
}
function saveRate(rate){try{localStorage.setItem(STORAGE,JSON.stringify(rate))}catch{}}
let reference=readRate(),manual=null,direction='EUR',requesting=false,lastAttempt=0;
const rateCard=el('section','card');
rateCard.append(el('h2','','Pretvornik EUR–JPY'));
const directionBar=el('div','j6-chipbar');directionBar.setAttribute('role','group');directionBar.setAttribute('aria-label','Smer pretvorbe');
const eur=button('EUR → JPY','j6-chip',()=>{direction='EUR';renderRate()});
const jpy=button('JPY → EUR','j6-chip',()=>{direction='JPY';renderRate()});
directionBar.append(eur,jpy);
const amountLabel=el('label','','Znesek v EUR');amountLabel.htmlFor='j6-amount';
const amount=el('input');amount.id='j6-amount';amount.inputMode='decimal';amount.value='100';amount.autocomplete='off';
const result=el('div','j6-result');
const resultValue=el('div','j6-amount','—'),resultLabel=el('div','muted','');
result.append(resultValue,resultLabel);
const rateInfo=el('p','muted','');
const fetchInfo=el('p','muted','');fetchInfo.setAttribute('role','status');
const refreshButton=button('↻ Osveži referenčni tečaj','secondary',()=>refreshRate(true));
const manualToggle=button('Vnesi ročni tečaj','secondary',()=>{manualBox.hidden=!manualBox.hidden});
const manualBox=el('div','j6-manual');manualBox.hidden=true;
const manualLabel=el('label','','Ročni tečaj: 1 EUR = koliko JPY?');manualLabel.htmlFor='j6-manual-rate';
const manualInput=el('input');manualInput.id='j6-manual-rate';manualInput.inputMode='decimal';manualInput.placeholder='Vnesi vrednost';
const manualInfo=el('p','muted','');
const manualUse=button('Uporabi ročni tečaj','',()=>{
 const n=parseNumber(manualInput.value);
 if(!validRate(n)){manualInfo.textContent='Vnesi veljavno pozitivno vrednost.';return}
 manual=n;manualInfo.textContent='Ročni tečaj je aktiven (ni preverjen).';renderRate();
});
const useReference=button('Uporabi shranjeni referenčni tečaj','secondary',()=>{
 manual=null;manualInfo.textContent='';renderRate();
});
manualBox.append(manualLabel,manualInput,manualUse,useReference,manualInfo);
const format=(value,currency)=>new Intl.NumberFormat('sl-SI',{style:'currency',currency,
  minimumFractionDigits:currency==='JPY'?0:2,maximumFractionDigits:currency==='JPY'?0:2}).format(value);
function parseNumber(s){
  const str=String(s).trim().replace(',','.');
  if(!/^\d+(?:\.\d+)?$/.test(str))return NaN;
  return Number(str);
}
function renderRate(){
  const rate=manual===null?reference?.rate:manual;
  eur.setAttribute('aria-pressed',String(direction==='EUR'));
  jpy.setAttribute('aria-pressed',String(direction==='JPY'));
  amountLabel.textContent='Znesek v '+direction;
  const n=parseNumber(amount.value);
  const target=direction==='EUR'?'JPY':'EUR';
  const converted=direction==='EUR'?n*rate:n/rate;
  resultValue.textContent=Number.isFinite(n)&&n>=0&&validRate(rate)&&Number.isFinite(converted)?format(converted,target):'—';
  resultLabel.textContent=!Number.isFinite(n)?'Vnesi veljaven znesek.':!validRate(rate)?'Najprej pridobi ali vnesi tečaj.':'Približen preračun v '+target;
  if(manual!==null)rateInfo.textContent='Ročni tečaj · 1 EUR = '+manual.toLocaleString('sl-SI',{maximumFractionDigits:4})+' JPY';
  else if(reference)rateInfo.textContent='Frankfurter · 1 EUR = '+reference.rate.toLocaleString('sl-SI',{maximumFractionDigits:4})+' JPY · datum tečaja '+reference.date;
  else rateInfo.textContent='Referenčni tečaj še ni shranjen.';
}
amount.addEventListener('input',renderRate);
rateCard.append(directionBar,amountLabel,amount,result,rateInfo,fetchInfo,refreshButton,manualToggle,manualBox,
  el('p','muted','Referenčni preračun. Banka, kartica ali menjalnica lahko uporabijo drug tečaj in provizijo.'));
pages.get('currency').append(rateCard);
renderRate();

refreshRate=async function(force){
  if(requesting)return;
  if(!force&&(reference&&Date.now()-reference.fetchedAt<6*3600000||Date.now()-lastAttempt<60000))return;
  lastAttempt=Date.now();
  if(navigator.onLine===false){
    fetchInfo.textContent=reference?'Brez povezave · uporabi shranjeni referenčni ali ročni tečaj.':'Brez povezave · vnesi ročni tečaj.';
    renderRate();return;
  }
  requesting=true;refreshButton.disabled=true;fetchInfo.textContent='Osvežujem tečaj …';
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  try{
    const res=await fetch(RATE_URL,{signal:controller.signal,cache:'no-store',credentials:'omit'});
    if(!res.ok)throw Error('HTTP '+res.status);
    const data=await res.json();
    if(data.base!=='EUR'||data.quote!=='JPY'||!validRate(data.rate)||!validDate(data.date))throw Error('Neveljaven tečaj');
    reference={rate:data.rate,date:data.date,fetchedAt:Date.now()};
    saveRate(reference);
    if(force)manual=null;
    fetchInfo.textContent=manual!==null?'Referenčni tečaj osvežen. Ročni tečaj ostaja aktiven.':'Zadnji referenčni tečaj je shranjen tudi za uporabo brez povezave.';
  }catch{
    fetchInfo.textContent=reference?'Osvežitev ni uspela. Shranjeni tečaj je viden z datumom.':'Tečaja ni bilo mogoče pridobiti. Vnesi ga ročno.';
  }finally{clearTimeout(timer);requesting=false;refreshButton.disabled=false;renderRate()}
};

// No request until the currency page is first opened; optionally refresh when revisited.
navigate('home');
})();
