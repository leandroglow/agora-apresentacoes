const casa=document.documentElement.dataset.home==='casa';
const {mountIrrigation}=casa?{}:await import('../evidencias-k21/irrigacao.js?v=1');
const {renderPrograms}=casa?{}:await import('../evidencias-k21/programas.js?v=20261104');
const home=casa?await import('../agora-casa/remote.js?v=2012v1'):null;
const {bindBedroom}=casa?await import('../agora-casa/quarto.js?v=2112v1'):{};
let bedroom,manualBedroom=false;
const cfg=casa?{api:'https://project-pyfyj.vercel.app/api/ha-casa',
 clerkPublishableKey:'pk_live_Y2xlcmsuYXByZXNlbnRhY29lcy5hZ29yYWNvbnMuY29tLmJyJA'}:window.K21_CONFIG;
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const app=$('#app'),gate=$('#gate'),login=$('#login'),msg=$('#msg');
const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const time=v=>{const date=new Date(v);return isNaN(date)?'—':date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})};
const paths={
 audio:'M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4',tv:'M3 4h18v13H3zM8 21h8m-4-4v4',
 exit:'M9 4H4v16h5m-1-8h13m-5-5 5 5-5 5',blind:'M3 4h18v3H3zM5 10h14M5 13h14M5 16h14M5 19h14M21 7v11',
 sofa:'M5 12V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M6 15h12v-3a2 2 0 1 1 4 0v7H2v-7a2 2 0 1 1 4 0zM5 19v2m14-2v2',
 bed:'M3 18v2m18-2v2M3 18h18v-5H3zM5 13V6h14v7M8 12v-2h8v2',stove:'M4 4h16v16H4zM4 10h16M8 7h.5m3.5 0h.5M8 14h8',
 water:'M3 12h18q-1 7-6 7H9q-5 0-6-7M5 12V6q1-4 5 0M8 19l-1 2m9-2 1 2',plant:'M12 21v-7Q1 14 3 4q11 0 9 10m0 3q0-10 9-10 1 9-9 10',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6', play:'M7 4v16l13-8z',next:'M5 5v14l11-7zM19 5v14',prev:'M19 5v14L8 12zM5 5v14', volume:'M4 9h4l5-5v16l-5-5H4zM17 8q4 4 0 8M20 5q6 7 0 14',
 door:'M4 20h16M6 20V4h12v16M14 12h.5',bar:'M2 12h20M6 8h12m-9 8h6'};
const icon=n=>`<svg aria-hidden="true" viewBox="0 0 24 24" class="ico">${paths[n]?`<path d="${paths[n]}"/>`:`<use href="../galpao-017/icons.svg#${n}"/>`}</svg>`;
const groups=cfg.card?.groups||[],devices=casa?home.DEVICES:groups.flatMap(g=>g.items),
 list=type=>devices.filter(d=>d.id.startsWith(type+'.')),scenes=list('scene'),sounds=list('media_player'),switches=list('switch');
const rooms=groups.map((g,i)=>({...g,i,s:g.items.filter(d=>d.id.startsWith('switch.'))})).filter(g=>g.s.length||g.items.some(d=>d.id===scenes[4]?.id));
const nav=casa?[['inicio','LayoutGrid','Visão geral'],['luzes','Lightbulb','Luzes'],['tv','tv','TV'],['som','audio','Som'],['locais','MapPin','Locais']]:
 [['inicio','LayoutGrid','Visão geral'],['ambientes','House','Ambientes'],['rotinas','Zap','Rotinas'],['som','audio','Som'],['irrigacao','Droplets','Irrigação']];
const available=s=>s&&s.state&&!['unavailable','unknown'].includes(s.state);
const label=(s,v)=>{const el=$(s); if(el)el.textContent=v};
let session,epoch=0,loading=0,timer,remote,irrig,programKey,states={},toastTimer,tab='inicio',room=-1,filter=false,last=0;
const art=new Map(),busy=new Set(),pending=new Set();
function toast(s){clearTimeout(toastTimer);label('#toast',s);toastTimer=setTimeout(()=>label('#toast',''),3600)}
function cleanArt(k){const e=art.get(k);if(e?.url)URL.revokeObjectURL(e.url);art.delete(k)}
function clear(message,again=false){
 epoch++;loading++;clearTimeout(timer);pending.forEach(r=>r.abort());pending.clear();
 busy.clear();irrig?.destroy();irrig=null;remote=null;states={};last=0;programKey=null;
 for(const id of art.keys())cleanArt(id);
 app.replaceChildren();app.hidden=true;gate.hidden=false;msg.textContent=message;
 login.hidden=!!session;$('#leave').hidden=!session;$('#retry').hidden=!again;toast('');
}
const live=v=>v===epoch&&session?.id&&window.Clerk?.session?.id===session.id;
async function request(body,cover,light){
 const v=epoch;if(!live(v))throw Error('Sessão encerrada.');
 const token=await session.getToken();if(!token||!live(v))throw Error('Entre novamente.');
 const controller=new AbortController();pending.add(controller);
 const timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const url=new URL(cfg.api);if(light)url.searchParams.set('luz',light);if(cover)url.search=new URLSearchParams(cover);
  const r=await fetch(url,{method:body?'POST':'GET',cache:'no-store',credentials:'omit',redirect:'error',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:controller.signal});
  if(!r.ok)throw Object.assign(Error('Não foi possível confirmar a conexão.'),{status:r.status});
  const data=await (cover?r.blob():r.json());
  if(!live(v)||data?.error||data?.accepted===false||data?.ok===false)throw Error('Envio não confirmado.');
  return data;
 }finally{clearTimeout(timeout);pending.delete(controller)}
}
async function refresh(){
 const v=epoch,stamp=++loading;clearTimeout(timer);if(!live(v))return;
 app.classList.add('busy');
 try{
  const data=await request();if(!live(v)||stamp!==loading)return;
  if(!data?.states||typeof data.states!=='object'||!devices.some(d=>data.states[d.id]))throw Error('Sem dados');
  states=data.states;last=Date.now();
  if(!app.children.length)mount();
  paint(data);gate.hidden=true;app.hidden=false;
  timer=setTimeout(refresh,15000);
 }catch(err){
  if(!live(v)||stamp!==loading)return;
  const denied=[401,403].includes(err.status);
  clear(denied?'Sua sessão não tem acesso a este painel.':'Sem comunicação com a casa. Tente novamente.',true);
  if(!denied)timer=setTimeout(refresh,25000);
 }finally{if(loading===stamp)app.classList.remove('busy')}
}
async function send(body){
 const v=epoch,key=body.entity_id;if(!live(v)||Date.now()-last>35000){await refresh();throw Error('Atualize o painel.')}
 if(busy.has(key))throw Error('Aguarde o comando anterior.');
 busy.add(key);
 try{await request(body);if(live(v)){toast('Comando enviado');clearTimeout(timer);timer=setTimeout(refresh,450);}}
 finally{if(live(v))busy.delete(key)}
}
function choose(s){
 if(session?.id===s?.id&&session!==undefined)return;
 session=s||null;room=-1;filter=false;
 clear(s?'Atualizando o painel…':'Entre com sua conta Ágora.');
 if(s)refresh();
}
async function start(){
 const load=(src,pk)=>new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=src;s.crossOrigin='anonymous';if(pk)s.setAttribute('data-clerk-publishable-key',pk);
  s.onload=resolve;s.onerror=reject;document.head.append(s);
 });
 await load('https://cdn.jsdelivr.net/npm/@clerk/ui@1/dist/ui.browser.js');
 await load('https://cdn.jsdelivr.net/npm/@clerk/clerk-js@6/dist/clerk.browser.js',cfg.clerkPublishableKey);
 const target=location.origin+location.pathname+(location.hash==='#irrigacao'?'#irrigacao':'');
 const clerk=window.Clerk;
 await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},signInForceRedirectUrl:target,signUpForceRedirectUrl:target,appearance:{variables:{colorPrimary:'#856634',borderRadius:'14px'}}});
 login.onclick=()=>clerk.openSignIn({forceRedirectUrl:target});
 $('#leave').onclick=async()=>{session=null;clear('Saindo…');await clerk.signOut({redirectUrl:location.origin+location.pathname})};
 clerk.addListener(({session:s})=>choose(s));choose(clerk.session);
}
$('#retry').onclick=()=>session?refresh():location.reload();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session){manualBedroom=true;refresh()}});
window.addEventListener('pagehide',()=>{if(session)clear('Verificando sessão…')});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const title=casa?'Ágora <em>Casa</em>':'Evidências <em>K21</em>';
const head=(n,s,extra='')=>`<div class="heading"><h2>${icon(n)}${s}</h2>${extra}</div>`;
const jump=(page,s)=>`<button class="link" data-go="${page}">${s} ${icon('ChevronRight')}</button>`;
const tile=(d,i,lg=false)=>`<button class="toggle ${lg?'biglamp lamp'+i:''}" data-switch="${d.id}" disabled aria-pressed="false">
 ${lg?'<span class="glow"></span>':''}${icon(lg?['sofa','stove','door','bed'][i]:d.icon==='grape'?'plant':d.group==='other'?'Warehouse':'Lightbulb')}
 <span class="caption">${esc(d.label)}<small>—</small></span><i></i></button>`;
const scene=(i,txt,sym)=>`<button data-scene="${scenes[i].id}" aria-label="${esc(scenes[i].label)}" disabled>${icon(sym)}${txt}</button>`;
const roomIcon=i=>({4:'sofa',5:'stove',6:'LampCeiling',10:'bed',11:'Warehouse',12:'door',13:'water',14:'plant',15:'Settings'}[i]||'bed');
const weather=`<section class="card sky"><div class="forecast"><span id="weatherIcon"></span><strong id="temp"></strong><div><b id="condition"></b><small id="humidity"></small></div></div>
 <svg class="sunpath" viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true"><path d="M6 44Q150 -31 294 44"/><path id="sunline"/><circle id="sunpoint" r="4" cx="6" cy="44"/></svg>
 <div class="hours">${icon('Sunrise')}<span id="rise"></span><span id="day"></span><span id="set"></span>${icon('Sunset')}</div></section>`;
function quick(){return `<section class="card routine lampcard"><div class="art"></div>${head('Lightbulb','Iluminação')}<p>Todas as luzes</p><div class="pair">${scene(0,'Ligar','Power')}${scene(1,'Desligar','LightbulbOff')}</div></section>
 <section class="card routine shade"><div class="blind"></div>${head('blind','Persianas')}<p>Controle geral</p><div class="pair">${scene(2,'Abrir','ChevronsUp')}${scene(3,'Fechar','ChevronsDown')}</div></section>`}
function sound(d){
 return `<article class="card sound" data-media="${d.id}"><div class="track"><div class="cover">${icon('audio')}<img alt="" hidden></div><div><small>${esc(d.label)}</small><h3></h3><small class="artist"></small></div></div>
 <div class="audio">${['previous_track','play_pause','next_track'].map((s,i)=>`<button aria-label="${['Anterior','Reproduzir ou pausar','Próxima'][i]} · ${esc(d.label)}" data-play="media_${s}" disabled>${icon(['prev','play','next'][i])}</button>`).join('')}${icon('volume')}<input type="range" min="0" max="100" aria-label="Volume ${esc(d.label)}" disabled></div></article>`
}
function evidence(){
 return `<div class="three" data-show="inicio rotinas">${quick()}${weather}</div>
 <section data-show="inicio ambientes" class="area">
 ${head('House','Ambientes','<button id="onOnly" class="pill" aria-pressed="false">Somente ligados</button>')}
 <div class="roomlist">${rooms.map(g=>`<button data-room="${g.i}">${icon(roomIcon(g.i))}<span>${esc(g.title)}<small></small></span>${icon('ChevronRight')}</button>`).join('')}</div><p id="empty" hidden>Nenhum interruptor ligado.</p>
 <div id="roomDetail" hidden><div class="heading"><button id="back">${icon('ChevronLeft')} Todos</button><h2 id="roomName"></h2></div>
 <div class="switches">${rooms.map(g=>g.s.map(d=>tile(d)).join('')).join('')}</div><div id="gardenAction">${scene(4,'Ligar jardim','plant')}</div></div></section>
 <section data-show="inicio som ambientes" id="players">${head('audio','Som',jump('som','Todas as Alexas'))}<div class="players">${sounds.map(sound).join('')}</div></section>
 <section data-show="inicio rotinas irrigacao" id="garden">
 ${head('Droplets','Irrigação',jump('irrigacao','Ver horários'))}
 <div id="irrigacao-zonas"></div><div id="irrigacao-programas"></div><small>Em rega manual, o tempo informado pela Rain Bird pode ser estimado.</small></section>
 <section class="card statusgrid" data-show="inicio rotinas">${list('sensor').map(s=>`<div>${esc(s.label.replace('Temperatura interna · ',''))}<b data-sensor="${s.id}"></b></div>`).join('')}</section>`;
}
function house(){
 return `<section data-show="inicio luzes"><div class="lamps">${devices.slice(0,4).map((d,i)=>tile(d,i,true)).join('')}
 <button class="toggle biglamp lamp4" id="bedroom" aria-pressed="false" disabled aria-label="Quarto, luz do teto"><span class="glow"></span>${icon('LampCeiling')}<span class="caption">Quarto<small>Consultando…</small></span><i></i></button></div></section>
 <div class="dual" data-show="inicio tv"><section class="card television">
 <div class="track"><div class="screen"></div><div><small>Sala</small><h2>TV Samsung</h2><small data-tv-state></small></div>
 <button data-entity="media_player.tv" class="circle power" disabled>${icon('Power')}</button></div>
 <div class="pair"><button id="details">${icon('Info')}Detalhes</button>${jump('tv','Controle remoto')}</div>
 <div id="tvInfo" hidden></div><div data-tv-host hidden></div></section>${weather}</div>
 <section data-show="inicio som" class="music-home">
 ${sound({id:'media_player.alexa_agora_casa',label:'Alexa · Casa'})}</section>
 <section data-show="inicio locais" class="others">${head('MapPin','Outros locais')}<div class="switches">${devices.slice(4).map((d,i)=>tile(d,i)).join('')}</div>
 <small class="locked">${icon('LockKeyhole')} Motor bloqueado</small></section>`;
}
function mount(){
 app.innerHTML=`<div class="shell"><header><div class="brand">ÁGORA<span>AUTOMAÇÃO</span></div>
 <nav>${nav.map(([k,i,s])=>`<button data-tab="${k}">${icon(i)}${s}</button>`).join('')}</nav>
 <div class="tools"><button class="sync" aria-label="Atualizar">${icon('RotateCcw')}<span>Atualizar</span></button><button class="circle" id="menu" aria-label="Opções de conta" aria-expanded="false">${icon('SlidersHorizontal')}</button></div>
 <div id="account" hidden><small id="stamp"></small><button id="logout">${icon('exit')} Sair da conta</button></div></header>
 <div class="hero"><div class="kicker">${icon('House')}${casa?'Residência':'Indaiatuba, SP'}</div><h1>${title}</h1><div class="meta"><span id="date"></span>${icon('Clock3')}<span id="clock"></span></div></div>
 <main>${casa?house():evidence()}</main><footer>ÁGORA <span>/</span> AUTOMAÇÃO <b id="updated"></b></footer></div>`;
 if(casa){
  remote=new home.Remote($('.television'),send,toast);
  bedroom=bindBedroom($('#bedroom'),request,toast);
 }
 else irrig=mountIrrigation($('#irrigacao-zonas'),{request,refresh});
 select(location.hash.slice(1),false);
}
function select(name,scroll=true){
 if(!app.children.length)return;
 tab=nav.some(([k])=>k===name)?name:'inicio';room=-1;filter=false;
 app.dataset.tab=tab;
 all('[data-tab]').filter(b=>b!==app).forEach(b=>b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false'));
 all('[data-show]').forEach(n=>n.hidden=!n.dataset.show.split(' ').includes(tab));
 if(casa){
  $('[data-tv-host]').hidden=tab!=='tv';$('.television .pair').hidden=tab==='tv';$('#tvInfo').hidden=true;
 }else{showRooms();$('#irrigacao-programas').hidden=tab!=='irrigacao';$('#garden .link').hidden=tab==='irrigacao'}
 if(scroll){history.replaceState(null,'',location.pathname+(tab==='inicio'?'':'#'+tab));window.scrollTo(0,0)}
}
window.addEventListener('hashchange',()=>select(location.hash.slice(1)));
function showRooms(){
 const detail=room>=0;
 $('.roomlist').hidden=detail;$('#roomDetail').hidden=!detail;
 $('#onOnly').setAttribute('aria-pressed',String(filter));
 for(const g of rooms){
  const btn=$(`[data-room="${g.i}"]`),on=g.s.filter(d=>states[d.id]?.state==='on').length,seen=g.s.filter(d=>['on','off'].includes(states[d.id]?.state)).length;
  btn.hidden=filter&&!on;btn.classList.toggle('active',on>0);
  btn.querySelector('small').textContent=on?on+(on===1?' ligado':' ligados'):!seen?'Indisponível':seen===g.s.length?'Tudo desligado':(g.s.length-seen)+' sem sinal';
  if(g.i===room)label('#roomName',g.title);
  for(const d of g.s)$(`[data-switch="${d.id}"]`).hidden=g.i!==room||(filter&&states[d.id]?.state!=='on');
 }
 $('#empty').hidden=!!(detail?$('.switches button:not([hidden])'):$('.roomlist button:not([hidden])'));
 $('#gardenAction').hidden=room!==14||filter;
 $('#players').hidden=tab!=='som'&&tab!=='inicio'&&!groups[room]?.items.some(d=>d.id.startsWith('media_player.'));
 $('#players .link').hidden=tab==='som';
 all('[data-media]').forEach((n,i)=>n.hidden=tab==='ambientes'?!groups[room]?.items.some(d=>d.id===n.dataset.media):tab==='inicio'&&i>0);
}
function paint(data){
 const now=new Date(),w=states['weather.forecast_home'],a=w?.attributes||{},day=states['sun.sun']?.state;
 label('#date',now.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:'America/Sao_Paulo'}));label('#clock',time(now));
 label('#updated','Atualizado às '+time(now));label('#stamp','Última leitura · '+time(now));
 const names={'clear-night':'Céu limpo',cloudy:'Nublado',fog:'Neblina',hail:'Granizo',lightning:'Trovoada','lightning-rainy':'Trovoada','partlycloudy':'Parcialmente nublado',pouring:'Chuva forte',rainy:'Chuvoso',snowy:'Neve',sunny:'Ensolarado',windy:'Ventando','windy-variant':'Ventando',exceptional:'Condição especial'};
 label('#condition',names[w?.state]||'Clima indisponível');
 label('#temp',available(w)&&a.temperature!=null?Number(a.temperature).toLocaleString('pt-BR',{maximumFractionDigits:1})+'°':'—');
 label('#humidity',available(w)&&a.humidity!=null?'Umidade '+Math.round(a.humidity)+'%':'');
 $('#weatherIcon').innerHTML=icon(/rain|pour/.test(w?.state)?'Droplets':day==='above_horizon'?'CloudSun':'CloudMoon');
 const rise=time(states['sensor.sun_next_dawn']?.state),set=time(states['sensor.sun_next_setting']?.state);
 label('#rise',rise);label('#set',set);label('#day',day==='above_horizon'?'Dia':day==='below_horizon'?'Noite':'Ciclo solar');
 const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3)),x=Math.max(0,Math.min(1,(mins(time(now))-mins(rise))/(mins(set)-mins(rise))));
 $('#sunpoint').style.display=Number.isFinite(x)?'':'none';
 if(Number.isFinite(x)){const X=6+288*x,Y=44-150*x*(1-x);$('#sunpoint').setAttribute('cx',X);$('#sunpoint').setAttribute('cy',Y);$('#sunline').setAttribute('d',`M6 44Q${6+144*x} ${44-75*x} ${X} ${Y}`)}
 for(const b of all('[data-switch]')){
  const v=states[b.dataset.switch]?.state;b.disabled=!['on','off'].includes(v);b.setAttribute('aria-pressed',String(v==='on'));b.querySelector('small').textContent=b.disabled?'Indisponível':v==='on'?'Ligado':'Desligado';
 }
 if(casa){
  remote.update(states);
  bedroom(data.bedroomOnline===true,manualBedroom);manualBedroom=false;
  const echo=$('.music-home [data-media]');
  paintSpeaker(echo);
  if(!data.echoLinked){
   echo.querySelector('h3').textContent='Aguardando vínculo';
   echo.querySelector('.artist').textContent='Alexa da casa ainda não cadastrada';
   echo.querySelectorAll('button,input').forEach(el=>el.disabled=true);
  }
  const t=states['media_player.tv']?.attributes||{};
  label('#tvInfo',[t.source,t.media_title,Number.isFinite(t.volume_level)?'Volume '+Math.round(t.volume_level*100)+'%':''].filter(Boolean).join(' · ')||(states['media_player.tv']?.state==='unavailable'?'Sem conexão com a Samsung pelo SmartThings.':'Sem informações da TV.'));
  return;
 }
 for(const b of all('[data-scene]'))b.disabled=!states[b.dataset.scene]||states[b.dataset.scene].state==='unavailable';
 for(const n of all('[data-sensor]')){const s=states[n.dataset.sensor];n.textContent=available(s)?n.dataset.sensor.startsWith('sensor.sun_')?time(s.state):s.state+' '+(s.attributes?.unit_of_measurement||''):'—'}
 showRooms();
 all('[data-media]').forEach(paintSpeaker);
 irrig.setStates(states);
 const key=JSON.stringify([data.programs,data.programEditor]);
 if(key!==programKey){renderPrograms($('#irrigacao-programas'),data.programs,data.programEditor);programKey=key}
}
function paintSpeaker(n){
 const id=n.dataset.media,s=states[id],a=s?.attributes||{},bits=a.supported_features||0,ok=available(s);
 n.querySelector('h3').textContent=a.media_title||(!ok?'Indisponível':({playing:'Reproduzindo',paused:'Em pausa',off:'Desligada'})[s.state]||'Pronta para tocar');
 const other=id===sounds[0]?.id?sounds.slice(1).filter(d=>states[d.id]?.state==='playing').map(d=>d.label.replace('Alexa · ','')).join(', '):'';
 n.querySelector('.artist').textContent=[...new Set([a.media_artist,a.media_album_name].filter(Boolean))].join(' · ')||(!a.media_title&&other?'Tocando em '+other:'');
 n.querySelectorAll('button').forEach((b,i)=>{b.disabled=!ok||!(bits&[16,16385,32][i]);if(i===1)b.innerHTML=icon(s?.state==='playing'?'Pause':'play')});
 const vol=n.querySelector('input');vol.disabled=!ok||!(bits&4);if(document.activeElement!==vol)vol.value=Math.round((a.volume_level||0)*100);
 const rev=a.media_title&&a.art_revision,img=n.querySelector('img');
 if(art.get(id)?.rev===rev)return;
 cleanArt(id);img.hidden=true;img.removeAttribute('src');
 if(rev){
  const item={rev};art.set(id,item);
  request(null,{art:id,rev}).then(blob=>{if(art.get(id)===item&&blob.type.startsWith('image/')){item.url=URL.createObjectURL(blob);img.src=item.url;img.hidden=false}}).catch(()=>{if(art.get(id)===item)cleanArt(id)});
 }
}
app.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.id==='menu'){const m=$('#account');m.hidden=!m.hidden;b.setAttribute('aria-expanded',String(!m.hidden));return}
 $('#account').hidden=true;$('#menu').setAttribute('aria-expanded','false');
 if(b.id==='logout')return $('#leave').click();
 if(b.classList.contains('sync')){manualBedroom=true;return refresh()}
 if(b.dataset.tab||b.dataset.go)return select(b.dataset.tab||b.dataset.go);
 if(b.id==='details'){$('#tvInfo').hidden=!$('#tvInfo').hidden;return}
 if(b.id==='onOnly'){filter=!filter;showRooms();return}
 if(b.id==='back'||b.dataset.room){
  if(tab!=='ambientes')select('ambientes');
  room=b.id==='back'?-1:Number(b.dataset.room);showRooms();window.scrollTo(0,0);return
 }
 const id=b.dataset.switch||b.dataset.scene||b.closest('[data-media]')?.dataset.media;
 if(!id)return;
 const service=b.dataset.switch?'switch.toggle':b.dataset.scene?'scene.turn_on':'media_player.'+b.dataset.play;
 if(b.dataset.scene&&!confirm(b.getAttribute('aria-label')+'?'))return;
 b.disabled=true;try{await send({entity_id:id,service})}catch{if(b.isConnected){toast('Envio não confirmado. Atualize antes de repetir.');refresh()}}
});
app.addEventListener('change',e=>{
 const m=e.target.closest('[data-media]');if(m)send({entity_id:m.dataset.media,service:'media_player.volume_set',volume_level:Number(e.target.value)/100}).catch(()=>toast('Volume não confirmado.'));
});
start().catch(()=>{msg.textContent='Não foi possível carregar o login.';$('#retry').hidden=false});
