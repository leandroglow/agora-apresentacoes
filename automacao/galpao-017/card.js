'use strict';
(() => {
const $ = (q, root = document) => root.querySelector(q);
const all = (q, root = document) => [...root.querySelectorAll(q)];
const icon = name => '<svg class="icon" aria-hidden="true"><use href="icons.svg#' + name + '"/></svg>';
const rooms = ['Fachada','Piso 2'];

const scenes = [['Ligar tudo',1,1,'Sun'],['Só fachada',1,0,'LampWallDown'],['Só Piso 2',0,1,'LampCeiling'],['Apagar tudo',0,0,'Moon']];
all('[data-icon]').forEach(n => {
  n.innerHTML = icon(n.dataset.icon);
  const svg = n.firstChild;
  n.classList.forEach(c => svg.classList.add(c));
  n.replaceWith(svg);
});
let toastTimer;
function toast(s){
  clearTimeout(toastTimer);
  const el = $('#toast');
  el.textContent = s;
  el.classList.add('visible');
  toastTimer = setTimeout(()=>el.classList.remove('visible'),4400);
}
function navigate(){
  const target = ['cameras','rotinas'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'inicio';
  all('main>section').forEach(el => el.hidden = el.id !== target);
  all('nav a').forEach(a=>{
    if(a.hash === '#'+target) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  $('#toast').classList.remove('visible');
  if(target!=='cameras') window.GalpaoCamera.destroy('');
  window.scrollTo(0,0);
}
window.addEventListener('popstate',navigate);
window.addEventListener('hashchange',navigate);
all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if(location.hash!==a.hash) history.pushState(null,'',a.hash);
  navigate();
}));
const timeZone = 'America/Sao_Paulo';
const dateFmt = new Intl.DateTimeFormat('pt-BR',{timeZone,weekday:'long',day:'numeric',month:'long'});
const timeFmt = new Intl.DateTimeFormat('pt-BR',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function date(){
  const d = new Date(), clock = timeFmt.format(d);
  $('#date').textContent = dateFmt.format(d);
  $('#clock').textContent = clock;

}
date();
setInterval(date,10000);
const settings=$('#settings');
all('[data-settings]').forEach(b=>b.onclick=()=>settings.showModal());
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
all('dialog').forEach(d=>d.addEventListener('click',e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
}));
function pref(key,value){
  try{
    if(value!==undefined)localStorage.setItem('a017-'+key,value);
    return localStorage.getItem('a017-'+key);
  }catch{return null}
}
function background(name){
  document.body.classList.toggle('alternate',name==='fachada');
  all('[data-scene]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.scene===name)));
}
function toggleTime(on){
  $('.time').hidden=!on;
  $('#showclock').setAttribute('aria-checked',String(on));
}
all('[data-scene]').forEach(btn=>btn.onclick=()=>{
  background(btn.dataset.scene);
  pref('background',btn.dataset.scene);
});
$('#showclock').onclick=()=>{
  const on=$('.time').hidden;
  toggleTime(on);
  pref('clock',on?'1':'0');
};

background(pref('background')==='fachada'?'fachada':'galpao');
toggleTime(pref('clock')!=='0');
navigate();

const weatherLabels = {
    'clear-night': 'Céu limpo', cloudy: 'Nublado', fog: 'Neblina', hail: 'Granizo',
    lightning: 'Trovoada', 'lightning-rainy': 'Trovoada', partlycloudy: 'Parcialmente nublado',
    pouring: 'Chuva forte', rainy: 'Chuvoso', snowy: 'Neve', 'snowy-rainy': 'Chuva e neve',
    sunny: 'Ensolarado', windy: 'Ventando', 'windy-variant': 'Ventando', exceptional: 'Condição especial',
  };
function solarTime(state){
  if (!state || !Number.isFinite(Date.parse(state))) return null;
  return timeFmt.format(new Date(state));
}
function weather(states){
  const w=states['weather.forecast_home'];
  const available = !!w && !['unavailable','unknown'].includes(w.state);
  const data=available ? w.attributes || {} : {};
  const day=states['sun.sun']?.state;
  const mode=w?.state;
  const glyph=mode==='sunny'?'Sun':mode==='clear-night'?'Moon':mode==='partlycloudy'?(day==='below_horizon'?'CloudMoon':'CloudSun'):'Cloud';
  $('#weather-icon').innerHTML=icon(glyph);
  const t=data.temperature;
  const valid=t!=null && t!=='' && Number.isFinite(Number(t));
  $('#temperature').textContent=valid?Number(t).toLocaleString('pt-BR',{maximumFractionDigits:1})+'°':'—';
  $('#unit').textContent=valid?(data.temperature_unit==='°F'?'F':'C'):'';
  $('#condition').textContent=available && Object.hasOwn(weatherLabels,mode)?weatherLabels[mode]:'Clima indisponível';
  const humidity=Number(data.humidity);
  $('#humidity').innerHTML=data.humidity!=null && Number.isFinite(humidity)?icon('Droplets')+'Umidade '+humidity+'%':'';
  const rise=solarTime(states['sensor.sun_next_rising']?.state);
  const set=solarTime(states['sensor.sun_next_setting']?.state);
  $('#rise').textContent=rise || '—';
  $('#set').textContent=set || '—';
  const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
  const validTimes=rise && set && minutes(set)>minutes(rise);
  $('.cycle').classList.toggle('missing',!validTimes);
  if(!validTimes)return;
  const f=(minutes(timeFmt.format(new Date()))-minutes(rise))/(minutes(set)-minutes(rise));
  const v=Math.max(0,Math.min(1,f));
  $('.sunpoint').classList.toggle('night',day==='below_horizon'||v!==f);
  $('.sunpoint').style.left = (4+92*v)+'%';
  $('.sunpoint').style.top = (53-186*v*(1-v))*100/58+'%';
  $('#lit-path').style.strokeDasharray=(v*100)+' 100';
}
const cfg=window.GALPAO_CONFIG;
const lightState=(states,i)=>{
  const state=states[cfg.lights[i]]?.state;
  return state==='on'?1:state==='off'?0:null;
};
function usable(states,key){
  const value=states[cfg.gate[key]]?.state;
  // A scene that hasn't been run yet can legitimately have state "unknown".
  return typeof value==='string' && value.length>0 && value!=='unavailable';
}
let api;
all('.main-grid .lamp').forEach(b=>$('.room-states').append(b.cloneNode(true)));
all('[data-light]').forEach(btn=>btn.onclick=()=>api.light(+btn.dataset.light));
all('[data-gate]').forEach(btn=>btn.onclick=()=>api.gate(btn.dataset.gate));
scenes.forEach(([label,a,b,symbol])=>{
  const item=document.createElement('button');
  item.className='scene panel';
  item.disabled=true;
  item.innerHTML=icon(symbol)+'<span><b>'+label+'</b><span class="sub"></span></span>';
  item.onclick=()=>api.routine([a,b]);
  $('.scenes').append(item);
});
$('#watch').onclick=()=>{
  if($('#panel').hidden)return;
  history.pushState(null,'','#cameras');
  navigate();
  window.GalpaoCamera.start();
};
$('#sync').onclick=()=>api.refresh(true);
function render(states,{busy=false,sending=null,feedback='',checked=null,online=false}={}){
  const lights=cfg.lights.map((_,i)=>lightState(states,i));
  all('[data-light]').forEach(b=>{
    const i=+b.dataset.light, state=lights[i];
    b.disabled=!online || busy || state===null;
    b.classList.toggle('unknown',state===null);
    b.setAttribute('aria-checked',String(state===1));
    b.setAttribute('aria-label',rooms[i]+(state===null?' indisponível':''));
    $('.sub',b).textContent=state===null?'Indisponível':state?'Ligada':'Desligada';
  });
  const known=online && lights.every(n=>n!==null);
  all('.scene').forEach((b,i)=>{
    const [,a,c]=scenes[i];
    const selected=known && lights[0]===a && lights[1]===c;
    b.disabled=!known || busy || selected;
    b.setAttribute('aria-pressed',String(selected));
    $('.sub',b).innerHTML=!known?'Indisponível':busy?'Atualizando…':selected?icon('Check')+'Em uso':'Aplicar';
  });
  const gateReady=online && Object.keys(cfg.gate).some(k=>usable(states,k));
  $('.gate').classList.toggle('sending',sending!==null);
  $('#gate-state').textContent=!gateReady?'Indisponível':feedback || 'Sem sensor de posição';
  all('[data-gate]').forEach(b=>{
    const key=b.dataset.gate;
    b.disabled=!online || !usable(states,key) || (sending!==null && (key!=='0' || sending==='0'));
  });
  $('#fresh').textContent=online?'Atualizar':'Reconectar';
  $('#checked-at').textContent=checked?'Última leitura às '+timeFmt.format(checked):'Aguardando leitura do Home Assistant.';
  weather(states);
}
function close(){
  if(settings.open)settings.close();
  $('#toast').classList.remove('visible');
  clearTimeout(toastTimer);
  render({});
  $('#panel').hidden=true;
}
window.GalpaoMenu={
  bind:actions=>{api=actions;}, close, render, toast, usable, lightState,
  syncing:on=>$('#sync').classList.toggle('busy',on),
  open:()=>{ $('#access').hidden=true;$('#panel').hidden=false;window.GalpaoCamera.render(); }
};
})();
