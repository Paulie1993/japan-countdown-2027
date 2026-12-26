/* Japan Countdown v5.0 — add-on for the existing v4 index.html.
   No credentials, storage migration or push subscription changes. */
(()=>{
  'use strict';
  if(window.JapanV5Installed)return;
  const get=id=>document.getElementById(id);
  const eventForm=get('eventForm'),timeInput=get('eventTime');
  const list=get('eventsList'),section=get('eventsSection'),hero=document.querySelector('.hero');
  const api=window.JapanCountdown;
  if(!eventForm||!timeInput||!list||!section||!hero||!api||
     typeof renderEvents!=='function'||typeof editEvent!=='function'||
     typeof action!=='function'||typeof loadEvents!=='function'){
    console.warn('Japan v5: manjkajo elementi ali funkcije obstoječe aplikacije.');
    return;
  }
  window.JapanV5Installed=true;

  const ZONE_NAMES={
    'Europe/Ljubljana':'Slovenija',
    'Europe/Helsinki':'Finska',
    'Asia/Tokyo':'Japonska'
  };
  const CATEGORIES=[
    ['all','Vse','calendar'],
    ['flight','Letala','✈️'],
    ['train','Vlaki','🚄'],
    ['hotel','Hoteli','🏨'],
    ['attraction','Atrakcije','🎢'],
    ['other','Drugo','📍']
  ];
  function category(type){
    if(type==='temple')return 'attraction';
    return ['flight','train','hotel','attraction'].includes(type)?type:'other';
  }

  const css=document.createElement('style');
  css.textContent=`
    .j5-clocks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}
    .j5-clock{background:#1d2c44;border:1px solid #ffffff15;border-radius:16px;padding:13px 10px;text-align:center;min-width:0}
    .j5-clock-title{font-size:13px;color:#c6d2e3;font-weight:600}
    .j5-clock-value{font-size:clamp(22px,6.6vw,32px);font-weight:750;color:#ffb7ce;margin:5px 0;font-variant-numeric:tabular-nums;letter-spacing:-.7px}
    .j5-clock-date{font-size:11px;color:#aab8cd;line-height:1.35}
    .j5-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:12px 0 15px}
    .j5-tabs .j5-tab{margin:0;padding:10px 4px;line-height:1.25;color:#e5eaf3;background:#293b55;border:1px solid #506179;border-radius:11px;font-size:12px;min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere}
    .j5-tabs .j5-tab[aria-pressed=true]{color:#111d32;background:#ffb7ce;border-color:#ffb7ce}
    .j5-tab-count{display:inline-block;margin-left:4px;opacity:.8;font-variant-numeric:tabular-nums;font-size:11px}
    .j5-tab:focus-visible{outline:2px solid #fff;outline-offset:2px}
    .j5-timezone-note{font-size:12px;color:#aab8cd;line-height:1.45;margin:-4px 0 12px}
    .j5-event-zone{font-size:12px;color:#b9c9dc;margin-top:5px}
    .j5-live-count{font-variant-numeric:tabular-nums}
    @media(min-width:560px){.j5-tabs{grid-template-columns:repeat(6,minmax(0,1fr))}}
  `;
  document.head.append(css);

  function element(tag,className,text){
    const el=document.createElement(tag);
    if(className)el.className=className;
    if(text!==undefined)el.textContent=text;
    return el;
  }

  // Time-zone picker: the SQL column was added by v4 setup-push.sql.
  let zoneSelect=get('eventTimezone');
  if(!zoneSelect){
    const label=element('label','','Časovni pas dogodka (lokalna ura)');
    label.htmlFor='eventTimezone';
    zoneSelect=document.createElement('select');
    zoneSelect.id='eventTimezone';
    for(const [value,name] of [['','Ni določen'],...Object.entries(ZONE_NAMES)]){
      const option=element('option','',name);
      option.value=value;zoneSelect.append(option);
    }
    const note=element('p','j5-timezone-note','Za natančno odštevanje vnesi uro kraja dogodka in izberi časovni pas. Če podatka ne poznaš, ga pusti praznega.');
    timeInput.after(label,zoneSelect,note);
  }

  // Clocks use system time with named zones, independent of the phone's local zone.
  const clocks=element('div','j5-clocks');
  clocks.setAttribute('aria-label','Trenutni čas v Sloveniji in na Japonskem');
  const clockViews=[];
  for(const [name,zone] of [['🇸🇮 Slovenija','Europe/Ljubljana'],['🇯🇵 Japonska','Asia/Tokyo']]){
    const card=element('div','j5-clock');
    const title=element('div','j5-clock-title',name);
    const clock=element('div','j5-clock-value','--:--:--');
    const date=element('div','j5-clock-date','');
    card.append(title,clock,date);clocks.append(card);
    clockViews.push({
      clock,date,
      timeFormat:new Intl.DateTimeFormat('sl-SI',{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}),
      dateFormat:new Intl.DateTimeFormat('sl-SI',{timeZone:zone,weekday:'short',day:'numeric',month:'short',year:'numeric'})
    });
  }
  // Place directly after the existing departure countdown, before account controls.
  const main=get('days')?.closest('section');
  (main||hero).after(clocks);

  let active='all',lastTripId=null;
  const tabs=element('div','j5-tabs');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','Filtriraj dogodke');
  const tabViews=new Map();
  for(const [id,title,icon] of CATEGORIES){
    const button=element('button','j5-tab',id==='all'?title:icon+' '+title);
    button.type='button';
    button.setAttribute('aria-pressed',String(id==='all'));
    const count=element('span','j5-tab-count','0');
    button.append(count);
    button.addEventListener('click',()=>{active=id;renderEvents()});
    tabs.append(button);
    tabViews.set(id,{button,count});
  }
  list.before(tabs);

  let countdowns=[];
  function renderV5(){
    const tripId=currentTrip?.id||null;
    if(lastTripId!==tripId){active='all';lastTripId=tripId}
    const all=Array.isArray(events)?events:[];
    for(const [id,view] of tabViews){
      const n=id==='all'?all.length:all.filter(e=>category(e.event_type)===id).length;
      view.button.setAttribute('aria-pressed',String(id===active));
      view.count.textContent=String(n);
    }
    const selected=active==='all'?all:all.filter(e=>category(e.event_type)===active);
    countdowns=[];
    list.replaceChildren();
    if(!selected.length){
      list.append(element('p','muted',all.length?'V tej kategoriji še ni dogodkov.':'Ni še dogodkov. Dodaj prvega!'));
      return;
    }
    for(const event of selected){
      const item=element('div','event');
      const icon=icons[event.event_type]||'📍';
      item.append(element('div','event-title',icon+' '+event.name));
      const date=new Date(event.event_date+'T12:00:00').toLocaleDateString('sl-SI');
      const time=event.event_time?' • '+event.event_time.slice(0,5):'';
      item.append(element('div','event-date',date+time));
      if(event.event_timezone&&ZONE_NAMES[event.event_timezone]){
        item.append(element('div','j5-event-zone','Časovni pas: '+ZONE_NAMES[event.event_timezone]));
      }
      if(event.location)item.append(element('p','muted','📍 '+event.location));
      if(event.notes)item.append(element('p','muted',event.notes));
      const countdown=element('div','event-remaining j5-live-count',api.remaining(event));
      countdowns.push({event,el:countdown});item.append(countdown);
      const buttons=element('div','event-actions');
      const edit=element('button','secondary','Uredi');
      edit.type='button';edit.onclick=()=>editEvent(event);
      const remove=element('button','danger','Izbriši');
      remove.type='button';remove.onclick=()=>deleteEvent(event);
      buttons.append(edit,remove);item.append(buttons);list.append(item);
    }
  }

  // Retain original edit UI and behavior; fill the additional, optional field.
  const originalEdit=editEvent;
  editEvent=function(event){
    originalEdit(event);
    zoneSelect.value=ZONE_NAMES[event.event_timezone]?event.event_timezone:'';
  };

  // Same v4 save flow, now including event_timezone. No changes to auth/permissions.
  eventForm.onsubmit=e=>{
    e.preventDefault();
    action(async()=>{
      if(!currentTrip)return;
      const name=get('eventName').value.trim();
      if(!name)throw Error('Vnesi ime dogodka.');
      const values={
        name,
        event_type:get('eventType').value,
        event_date:get('eventDate').value,
        event_time:get('eventTime').value||null,
        event_timezone:zoneSelect.value||null,
        location:get('eventLocation').value.trim(),
        notes:get('eventNotes').value.trim()
      };
      if(values.event_time&&values.event_timezone&&api.exactTime(values)===null){
        throw Error('Ta lokalna ura je neveljavna ali dvoumna. Preveri datum, uro in časovni pas.');
      }
      const tripId=currentTrip.id,originalEditingId=editingId;
      let result;
      if(originalEditingId){
        result=await db.from('events').update(values)
          .eq('id',originalEditingId).eq('trip_id',tripId).select('id').single();
      }else{
        result=await db.from('events').insert({...values,trip_id:tripId}).select('id').single();
      }
      if(result.error)throw result.error;
      if(currentTrip?.id!==tripId)return;
      if(active!=='all'&&active!==category(values.event_type))active=category(values.event_type);
      resetForm();
      await loadEvents();
      status('Dogodek je shranjen.');
    });
  };

  renderEvents=renderV5;
  if(currentTrip)renderEvents();
  let lastMinute=null;
  function tick(){
    const now=Date.now();
    for(const view of clockViews){
      view.clock.textContent=view.timeFormat.format(new Date(now));
      view.date.textContent=view.dateFormat.format(new Date(now));
    }
    const key=Math.floor(now/60000);
    if(key!==lastMinute){
      lastMinute=key;
      for(const row of countdowns){
        if(row.el.isConnected)row.el.textContent=api.remaining(row.event,now);
      }
    }
  }
  tick();
  setInterval(tick,1000);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){lastMinute=null;tick()}
  });
  const footer=document.querySelector('.container footer');
  if(footer)footer.innerHTML='🌸 JAPAN COUNTDOWN 2027<br>Version 5.0';
})();
