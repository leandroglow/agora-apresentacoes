'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const config=window.GALPAO_CONFIG;
  const view=window.GalpaoMenu;
  const requests=new Set();
  let clerk, sessionId, epoch=0, readStamp=0, tick, expiry, gateSeq=0, feedbackTimer;
  let states={}, checked=null, lightBusy=false, sending=null, feedback='';
  function render(){
    view.render(states,{busy:lightBusy,sending,feedback,checked,online:!!checked});
  }
  function clearTimers(){
    clearTimeout(tick);
    clearTimeout(expiry);
    clearTimeout(feedbackTimer);
  }
  function reset(message){
    epoch++;
    readStamp++;
    gateSeq++;
    clearTimers();
    requests.forEach(c=>c.abort());
    requests.clear();
    states={}; checked=null; lightBusy=false; sending=null; feedback='';
    view.syncing(false);
    window.GalpaoCamera.destroy('');
    view.close();
    $('access').hidden=false;
    $('message').textContent=message;
    $('leave').hidden=!clerk?.session;
    $('login').hidden=!!clerk?.session || !clerk?.loaded;
    $('retry').hidden=true;
  }
  function live(version){
    return version===epoch && !!sessionId && clerk?.session?.id===sessionId;
  }
  function requireSession(version){
    if(!live(version))throw Error('Sessão alterada.');
  }
  async function request(version,body){
    requireSession(version);
    const c=new AbortController();
    requests.add(c);
    const timeout=setTimeout(()=>c.abort(),18000);
    try{
      const token=await clerk.session.getToken();
      requireSession(version);
      if(!token){reset('Sua sessão expirou. Entre novamente.');$('retry').hidden=false;throw Error('Sem sessão');}
      if(body && document.hidden)throw Error('Aba inativa');
      const response=await fetch(config.api,{
        method:body?'POST':'GET',cache:'no-store',redirect:'error',signal:c.signal,
        headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},
        ...(body?{body:JSON.stringify(body)}:{})
      });
      requireSession(version);
      if(response.status===401 || response.status===403){
        reset(response.status===403?'Sua conta não tem acesso ao Galpão 017.':'Sua sessão expirou. Entre novamente.');
        $('retry').hidden=false;
        throw Error('Acesso encerrado');
      }
      if(!response.ok)throw Error('Conexão indisponível');
      const result=await response.json();
      requireSession(version);
      if(body && result?.accepted!==true)throw Error('Comando sem confirmação');
      return result;
    }finally{
      clearTimeout(timeout);
      requests.delete(c);
    }
  }
  function schedule(delay=15000){
    clearTimeout(tick);
    if(!lightBusy && !document.hidden && live(epoch))tick=setTimeout(()=>refresh(),delay);
  }
  function clearReading(){
    states={};checked=null;feedback='';
    clearTimeout(expiry);
    render();
  }
  async function read(version){
    const stamp=++readStamp;
    view.syncing(true);
    try{
      const result=await request(version);
      if(stamp!==readStamp)throw Error('Leitura substituída');
      const s=result?.states;
      if((result.project && result.project!=='galpao-017') || !s || typeof s!=='object'||Array.isArray(s)) throw Error('Dados inválidos');
      // Only retain the devices displayed on this property panel.
      states={};
      for(const id of [...config.lights,...Object.values(config.gate),'weather.forecast_home','sun.sun','sensor.sun_next_rising','sensor.sun_next_setting']){
        if(s[id])states[id]=s[id];
      }
      checked=new Date();
      clearTimeout(expiry);
      expiry=setTimeout(clearReading,38000);
      view.open();
      render();
      return states;
    }finally{
      if(stamp===readStamp)view.syncing(false);
    }
  }
  async function refresh(manual=false){
    if(!live(epoch)||lightBusy)return;
    const version=epoch;
    clearTimeout(tick);
    const stamp=readStamp+1;
    try{
      await read(version);
      if(!live(version)||stamp!==readStamp)return;
      if(manual)view.toast('Dados atualizados');
      schedule();
    }catch{
      if(!live(version)||stamp!==readStamp)return;
      reset('Não foi possível consultar o Galpão 017. Confira a conexão.');
      $('retry').hidden=false;
      schedule(20000);
    }
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const matches=(target,s)=>target.every((want,i)=>want===null || view.lightState(s,i)===want);
  async function applyLights(target){
    if(!live(epoch) || !checked || lightBusy || document.hidden)return;
    const version=epoch;
    clearTimeout(tick);
    lightBusy=true;
    render();
    let sent=0;
    let message='Iluminação já ajustada';
    try{
      // The existing API only supports toggle. Re-read before changing each circuit.
      // Never retry a write or toggle a second time on a delayed state update.
      for(let i=0;i<target.length;i++){
        if(target[i]===null)continue;
        const current=await read(version);
        if(!matchesKnown(target,current))throw Error('Luz indisponível');
        if(view.lightState(current,i)===target[i])continue;
        if(document.hidden)throw Error('Aba inativa');
        sent++;
        await request(version,{entity_id:config.lights[i],service:'switch.toggle'});
      }
      if(sent){
        message='Comando aceito. Aguardando o estado das luzes.';
        for(const delay of [500,1250,2400]){
          await wait(delay);
          if(!live(version)||document.hidden)break;
          const current=await read(version);
          if(matches(target,current)){
            message=target.includes(null)?'Luz atualizada':'Rotina aplicada';
            break;
          }
        }
      }
    }catch{
      if(!live(version))return;
      message=sent?'Confira as luzes. A alteração pode ter sido parcial.':'Não foi possível consultar as luzes.';
      try{await read(version);}catch{if(live(version))clearReading();}
    }finally{
      if(live(version)){
        lightBusy=false;
        render();
        view.toast(message);
        schedule(checked?15000:4000);
      }
    }
  }
  function matchesKnown(target,s){
    return target.every((want,i)=>want===null || view.lightState(s,i)!==null);
  }
  let lastGateAt=0;
  async function gate(key){
    const version=epoch;
    if(!live(version)||!checked||document.hidden||!Object.hasOwn(config.gate,key)||!view.usable(states,key))return;
    // Pause has priority, including while a previous request is in flight.
    if(sending!==null && (key!=='0'||sending==='0'))return;
    if(key!=='0' && Date.now()-lastGateAt<1200)return;
    lastGateAt=Date.now();
    const seq=++gateSeq;
    clearTimeout(feedbackTimer);
    sending=key;feedback='Enviando…';render();
    let accepted=false;
    try{
      await request(version,{entity_id:config.gate[key],service:'scene.turn_on'});
      accepted=true;
    }catch{
      // No retries. A timeout does not prove that the command was not received.
    }
    if(!live(version)||seq!==gateSeq)return;
    const label={'1':'Abrir','0':'Pausar','-1':'Fechar'}[key];
    sending=null;
    feedback=accepted?'Comando aceito':'Sem confirmação';
    render();
    view.toast(accepted?label+' · comando aceito pelo Home Assistant':label+' sem confirmação. Confira a câmera.');
    feedbackTimer=setTimeout(()=>{feedback='';render();},6500);
  }
  view.bind({
    refresh,gate,
    light:i=>{
      const v=view.lightState(states,i);
      if(v===null)return;
      applyLights(config.lights.map((_,k)=>k===i?1-v:null));
    },
    routine:applyLights
  });
  $('retry').onclick=()=>{if(live(epoch))refresh();else location.reload();};
  document.addEventListener('visibilitychange',()=>{
    clearTimeout(tick);
    if(document.hidden){clearReading();return;}
    if(live(epoch))refresh();
  });
  window.addEventListener('pagehide',()=>{reset('Atualizando acesso…');});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  function sessionChanged(session){
    const next=session?.id||null;
    if(next===sessionId)return;
    sessionId=next;
    reset(session?'Consultando Galpão 017…':'Entre para acessar o Galpão 017.');
    $('login').hidden=!!session;
    $('leave').hidden=!session;
    if(session)refresh();
  }
  async function signOut(){
    sessionId=null;
    reset('Saindo…');
    try{await clerk.signOut({redirectUrl:location.origin+location.pathname});location.replace(location.pathname);}
    catch{reset('Não foi possível sair. Tente novamente.');$('leave').hidden=false;}
  }
  async function start(){
    const ui=document.createElement('script');ui.src='https://cdn.jsdelivr.net/npm/@clerk/ui@1/dist/ui.browser.js';ui.crossOrigin='anonymous';
    await new Promise((resolve,reject)=>{ui.onload=resolve;ui.onerror=()=>reject(new Error('Não foi possível carregar a tela de login.'));document.head.append(ui);});
    const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/@clerk/clerk-js@6/dist/clerk.browser.js';script.crossOrigin='anonymous';script.setAttribute('data-clerk-publishable-key',config.clerkPublishableKey);
    await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>reject(new Error('Não foi possível carregar o login.'));document.head.append(script);});
    clerk=window.Clerk;window.GalpaoCamera?.setClerk(clerk);
    const destination=location.origin+location.pathname;
    await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},signInForceRedirectUrl:destination,signUpForceRedirectUrl:destination,appearance:{variables:{colorPrimary:'#b79b64',borderRadius:'16px'}}});
    $('login').onclick=()=>clerk.openSignIn({forceRedirectUrl:destination});

    $('logout').onclick=$('leave').onclick=signOut;
    clerk.addListener(({session})=>sessionChanged(session));
    sessionChanged(clerk.session);
  }
  start().catch(()=>{ reset('Não foi possível iniciar o acesso seguro.');$('retry').hidden=false; });
})();
