/* Japan Countdown 5.0 — shared by the browser and GitHub's weekly sender. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JapanCountdown=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const DEPARTURE=Date.parse('2027-02-22T06:35:00+01:00');
  const ZONES=['Europe/Ljubljana','Europe/Helsinki','Asia/Tokyo'];
  const formatters=new Map();
  function parts(t,z){
    if(!formatters.has(z))formatters.set(z,new Intl.DateTimeFormat('en-GB',{
      timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',
      hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
    }));
    return Object.fromEntries(formatters.get(z).formatToParts(new Date(t)).map(p=>[p.type,p.value]));
  }
  function dateStamp(date){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return NaN;
    const t=Date.parse(date+'T00:00:00Z');
    return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===date?t:NaN;
  }
  function wallStamp(t,z){
    const p=parts(t,z);
    return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
  }
  function exactTime(e){
    if(!ZONES.includes(e.event_timezone)||!Number.isFinite(dateStamp(e.event_date)))return null;
    const match=/^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?$/.exec(e.event_time||'');
    if(!match)return null;
    const h=Number(match[1]),m=Number(match[2]),s=Number(match[3]||0);
    if(h>23||m>59||s>59)return null;
    const wall=dateStamp(e.event_date)+h*3600000+m*60000+s*1000;
    // Test both sides of any daylight-saving change; reject ambiguous/nonexistent local times.
    const offsets=new Set();
    for(const delta of [-86400000,0,86400000]){
      const sample=wall+delta;
      offsets.add(wallStamp(sample,e.event_timezone)-sample);
    }
    const candidates=[...offsets].map(offset=>wall-offset)
      .filter(t=>wallStamp(t,e.event_timezone)===wall);
    if(candidates.length!==1)return null;
    return candidates[0]+Number((match[4]||'').padEnd(3,'0').slice(0,3)||0);
  }
  function duration(ms){
    const t=Math.max(0,Math.floor(ms/60000));
    return Math.floor(t/1440)+' d, '+Math.floor(t/60)%24+' h, '+t%60+' min';
  }
  function dateDays(e,now){
    const zone=ZONES.includes(e.event_timezone)?e.event_timezone:'Europe/Ljubljana';
    const p=parts(now,zone);
    return Math.round((dateStamp(e.event_date)-Date.UTC(+p.year,+p.month-1,+p.day))/86400000);
  }
  function remaining(e,now=Date.now()){
    const t=exactTime(e);
    if(t!==null)return t<=now?'Dogodek je že minil':'Še '+duration(t-now);
    const d=dateDays(e,now);
    if(!Number.isFinite(d))return 'Datum ni določen';
    if(d<0)return 'Dogodek je že minil';
    const note=!e.event_time?'ura ni določena':
      !ZONES.includes(e.event_timezone)?'časovni pas ni določen':'preveri lokalno uro';
    return (d===0?'Danes':'Še '+d+' d')+' · '+note;
  }
  function upcoming(e,now=Date.now()){
    const t=exactTime(e);
    return t!==null?t>now:dateDays(e,now)>=0;
  }
  return {DEPARTURE,ZONES,exactTime,duration,remaining,upcoming};
});
