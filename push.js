/* Add only the PUBLIC key generated on your phone. Never paste secrets here. */
const JAPAN_VAPID_PUBLIC = 'BDb9zq1rf7bt6rSUeogJQwyzNnocNsru71BEc1J-7RPAMZ7-Vy6598tbCMtYGuIGljbFEhy-WIXjVQXDEv2opN4';
(()=>{
  'use strict';
  const get=id=>document.getElementById(id);
  const section=get('tripSection');
  if(!section)return;
  const panel=document.createElement('div');
  panel.style.cssText='border-top:1px solid #ffffff22;margin-top:18px;padding-top:12px';
  panel.innerHTML='<h3>🔔 Nedeljska obvestila</h3><p class="muted">Vsako nedeljo ob 10.00 (slovenski čas). Imena dogodkov so lahko vidna na zaklenjenem zaslonu.</p><button id="pushEnable" type="button">Omogoči obvestila</button><button id="pushDisable" class="secondary" type="button">Izključi obvestila</button><p id="pushInfo" class="muted" role="status"></p>';
  section.append(panel);
  const say=s=>get('pushInfo').textContent=s;
  let pending=false;
  async function locked(fn){
    if(pending)return;
    pending=true;get('pushEnable').disabled=true;get('pushDisable').disabled=true;
    try{await fn()}catch(e){say('Napaka: '+(e.message||'poskusi ponovno.'))}
    finally{pending=false;get('pushEnable').disabled=false;get('pushDisable').disabled=false}
  }
  function publicKeyBytes(){
    if(!/^[A-Za-z0-9_-]{87}$/.test(JAPAN_VAPID_PUBLIC))throw Error('Javni VAPID ključ še ni nastavljen.');
    const raw=atob(JAPAN_VAPID_PUBLIC.replace(/-/g,'+').replace(/_/g,'/')+'=');
    return Uint8Array.from(raw,c=>c.charCodeAt(0));
  }
  async function registration(){
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))
      throw Error('Uporabi Chrome na Androidu in odpri objavljeno aplikacijo.');
    let timer;
    try{return await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Service worker še ni pripravljen. Osveži aplikacijo.')),10000)
    })])}finally{clearTimeout(timer)}
  }
  async function removeExisting(reg,strict=false){
    const old=await reg.pushManager.getSubscription();
    if(!old)return;
    const endpoint=old.endpoint;
    // Unsubscribe first, so even an offline sign-out cannot keep receiving pushes.
    const removed=await old.unsubscribe();
    if(!removed && await reg.pushManager.getSubscription())throw Error('Naročnine ni bilo mogoče izključiti.');
    if(currentUser){
      const {error}=await db.from('push_subscriptions').delete().eq('endpoint',endpoint).eq('user_id',currentUser.id);
      if(error&&strict)throw error;
    }
  }
  async function enable(){
    if(!currentUser||!currentTrip)throw Error('Najprej izberi skupino.');
    const key=publicKeyBytes();
    if(!('Notification' in window))throw Error('Obvestila niso podprta.');
    const permission=await Notification.requestPermission();
    if(permission!=='granted')throw Error('Dovoli obvestila v nastavitvah Chroma in telefona.');
    const reg=await registration();
    const userId=currentUser.id,tripId=currentTrip.id;
    await removeExisting(reg);
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    try{
      if(currentUser?.id!==userId||currentTrip?.id!==tripId)throw Error('Skupina se je med prijavo spremenila.');
      const body=sub.toJSON();
      const {error}=await db.from('push_subscriptions').upsert({
        endpoint:sub.endpoint,subscription:body,user_id:userId,trip_id:tripId
      },{onConflict:'endpoint'});
      if(error)throw error;
    }catch(e){await sub.unsubscribe();throw e}
    say('Obvestila so omogočena na tem telefonu. Počakaj na testno obvestilo.');
  }
  get('pushEnable').onclick=()=>locked(enable);
  get('pushDisable').onclick=()=>locked(async()=>{
    await removeExisting(await registration(),true);
    say('Obvestila so izključena na tem telefonu.');
  });
  // Signing out explicitly withdraws notifications for the current browser.
  const logout=get('logoutBtn');
  const original=logout.onclick;
  if(typeof original==='function'){
    logout.onclick=async function(e){
      if(pending)return;
      logout.disabled=true;
      try{
        if('serviceWorker' in navigator && 'PushManager' in window){
          const reg=await registration();
          await removeExisting(reg);
        }
        original.call(this,e);
      }catch(err){
        get('status').textContent='Odjava ustavljena: '+err.message+' Najprej izključi obvestila v aplikaciji ali nastavitvah brskalnika.';
      }finally{logout.disabled=false}
    };
  }
})();
(() => {
  const section = document.getElementById("tripSection");
  if (!section) return;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary";
  button.textContent = "🔧 Diagnostika obvestil";

  const result = document.createElement("pre");
  result.style.whiteSpace = "pre-wrap";
  result.style.fontSize = "13px";

  section.append(button, result);

  button.onclick = async () => {
    const lines = [];
    result.textContent = "Preverjam ...";

    try {
      lines.push(
        "Dovoljenje: " + Notification.permission
      );

      const reg =
        await navigator.serviceWorker.getRegistration();

      lines.push(
        "Service Worker: " +
        (reg?.active ? "OK" : "NI AKTIVEN")
      );

      if (!reg?.active) {
        result.textContent = lines.join("\n");
        return;
      }

      const sub = await reg.pushManager.getSubscription();

      lines.push(
        "Lokalna naročnina: " +
        (sub ? "OBSTAJA" : "MANJKA")
      );

      if (sub) {
        const key = sub.options.applicationServerKey;

        if (key) {
          const encoded = btoa(
            String.fromCharCode(...new Uint8Array(key))
          ).replace(/\+/g, "-")
           .replace(/\//g, "_")
           .replace(/=+$/, "");

          lines.push(
            "VAPID v brskalniku: " +
            (encoded === JAPAN_VAPID_PUBLIC
              ? "SE UJEMA"
              : "SE NE UJEMA")
          );
        }

        if (currentUser) {
          const { count, error } = await db
            .from("push_subscriptions")
            .select("endpoint", {
              count: "exact",
              head: true
            })
            .eq("endpoint", sub.endpoint)
            .eq("user_id", currentUser.id);

          lines.push(
            "Naročnina v bazi: " +
            (error ? "PREVERJANJE NI USPELO"
              : count === 1 ? "NAJDENA"
              : "NI VIDNA")
          );
        }
      }

      if (Notification.permission === "granted") {
        await reg.showNotification(
          "🇯🇵 Japan Countdown – TEST",
          {
            body: "Lokalno testno obvestilo.",
            icon: "./icon-192.png"
          }
        );

        lines.push("Lokalni test: ZAHTEVA USPEŠNA");
      }

    } catch (error) {
      lines.push("Napaka: " + error.name);
    }

    result.textContent = lines.join("\n");
  };
})();