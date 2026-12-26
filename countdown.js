/* Shared event countdown: browser and server use identical time-zone rules. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JapanCountdown=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const DEPARTURE=Date.parse('2027-02-22T06:35:00+01:00');
  const ZONES=['Europe/Ljubljana','Europe/Helsinki','Asia/Tokyo'];
  function parts(t,z){
    return Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
      timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',
      hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
    }).formatToParts(new Date(t)).map(p=>[p.type,p.value]));
  }
  function exactTime(e){
    if(!ZONES.includes(e.event_timezone)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(e.event_date||'')||
       !/^\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(e.event_time||''))return null;
    const [y,m,d]=e.event_date.split('-').map(Number);
    const [h,min,s=0]=e.event_time.split(':').map(Number);
    const desired=Date.UTC(y,m-1,d,h,min,Math.floor(s));
    if(!Number.isFinite(desired))return null;
    let t=desired;
    for(let i=0;i<4;i++){
      const p=parts(t,e.event_timezone);
      const local=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
      if(local===desired)return t;
      t+=desired-local;
    }
    return null; // Nonexistent local time during a daylight-saving transition.
  }
  function duration(ms){
    const t=Math.max(0,Math.floor(ms/60000));
    return Math.floor(t/1440)+' d, '+Math.floor(t/60)%24+' h, '+t%60+' min';
  }
  function dateDays(date,now){
    const p=parts(now,'Europe/Ljubljana');
    const day=Date.UTC(+p.year,+p.month-1,+p.day);
    return Math.round((Date.parse(date+'T00:00:00Z')-day)/86400000);
  }
  function remaining(e,now=Date.now()){
    const t=exactTime(e);
    if(t!==null)return t<=now?'Dogodek je že minil':'Še '+duration(t-now);
    const d=dateDays(e.event_date,now);
    if(!Number.isFinite(d))return 'Datum ni določen';
    if(d<0)return 'Dogodek je že minil';
    if(d===0)return 'Danes · brez natančne ure';
    return 'Še '+d+' d · brez natančne ure';
  }
  function upcoming(e,now=Date.now()){
    const t=exactTime(e);
    return t!==null?t>now:dateDays(e.event_date,now)>=0;
  }
  return {DEPARTURE,ZONES,exactTime,duration,remaining,upcoming};
});
