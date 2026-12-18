import {billing} from './faturamento.js?v=181226';
import {mountDirectory} from './link-directory.js?v=20261122-1';
import {forecast,pixTypeLabel} from './rh-forecast.js?v=20261121-individual';
import {copyPaymentPix} from './pix-clipboard.js?v=20261121-individual';
import {renderFinancial,applyFinancialFilters} from './finance-view.js?v=20261211-1';
'use strict';
(() => {
const API='https://agora-apresentacoes.vercel.app/api/dashboard';
const RETURN='https://apresentacoes.agoracons.com.br/dashboard/';
const PK='pk_live_Y2xlcmsuYXByZXNlbnRhY29lcy5hZ29yYWNvbnMuY29tLmJyJA';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={link:'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2',home:'M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10',folder:'M3 6h7l2 2h9v12H3Z M3 6V4h6l2 2',money:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 6v12m3-9c-4-3-8 2-3 3s1 6-3 3',database:'M4 6c0-5 16-5 16 0s-16 5-16 0v12c0 5 16 5 16 0V6M4 10c0 5 16 5 16 0M4 14c0 5 16 5 16 0',cart:'M2 3h3l3 13h11l3-10H6M9 20h.01M18 20h.01',people:'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 21v-3c0-7 12-7 12 0v3Zm12 0h8v-3c0-4-3-6-6-5',chart:'M4 21V11h4v10Zm6 0V7h4v14Zm6 0V3h4v18Z',megaphone:'M3 10v5h4l12 5V4L7 10ZM7 15l2 6h3l-2-5M22 9v6',scales:'M12 3v18m-5 0h10M3 7h18M6 7l-4 9h8Zm12 0-4 9h8Z',file:'M5 2h9l5 5v15H5Zm9 0v6h5M8 12h8m-8 4h8',network:'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4M5 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4M20 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4M11 7 6 17m1 2 11-1',lock:'M6 10V7c0-8 12-8 12 0v3M4 10h16v12H4Zm8 5v3',image:'M3 3h18v18H3ZM3 18l6-7 5 5 3-4 4 6M16 7h.01',search:'M16 16l6 6M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',calendar:'M4 5h16v16H4ZM8 2v6m8-6v6M4 10h16m-13 4h3',arrow:'M8 4l8 8-8 8'};
const icon=(id)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]||paths.file}"/></svg>`;
const nav=[['overview','Visão geral','home'],['projetos','Projetos e clientes','folder'],['financeiro','Financeiro','money'],['faturamento','Faturamento','money'],['compras','Compras e estoque','cart'],['rh','Equipe e RH','people'],['comercial','Comercial','chart'],['marketing','Marketing','megaphone'],['automacao','Automação','home'],['juridico','Jurídico','scales'],['documentos','Documentos','file'],['coordenacao','Coordenação IA','network'],['ti','TI e acessos','lock'],['links','Links','link']];
let data=null,clerk=null,sessionId=null,controller=null,requestId=0,current='overview',signInMounted=false,rhRefreshTimer=null,financialPeriod='next7days',refreshPromise=null,refreshGeneration=0;
const list=v=>Array.isArray(v)?v:[];
function url(v){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&['drive.google.com','docs.google.com','apresentacoes.agoracons.com.br','agora-apresentacoes.vercel.app','ha.agoracons.com.br'].includes(u.hostname)?u.href:null}catch{return null}}
const link=(x,cls='outline')=>url(x.url)?`<a class="${cls}" href="${esc(url(x.url))}" target="_blank" rel="noopener noreferrer">${esc(x.label||x.title||'Abrir fonte')} ↗</a>`:'';
const links=x=>`<div class="detail-links">${list(x.links).map(v=>link(v)).join('')}${x.url?link({label:'Abrir fonte',url:x.url}):''}</div>`;
const date=v=>/^\d{4}-\d{2}-\d{2}/.test(v||'')?v.slice(0,10).split('-').reverse().join('/'):'Sem data confirmada';
const source=x=>`<div class="source">Fonte: ${esc(x.source||'Cadastro central Ágora')}<br>Registro: ${esc(date(x.asOf||data?.meta?.asOf))}</div>`;
const money=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'A consolidar';
const moduleData=id=>list(data?.modules).find(x=>x.id===id)||{};
function showDialog(title,body){$('#detail-content').innerHTML=`<h2 id="detail-title">${esc(title)}</h2>${body}`;if(!$('#detail').open)$('#detail').showModal()}
function detailProject(id){
 const p=list(data?.projects).find(p=>p.id===id);
 if(!p)return;
 showDialog(`${p.id} | ${p.name}`,`<p>${esc(p.description||p.subtitle)}</p><button id="scope-project" class="primary">Ver o dia desta obra →</button>${links(p)}${source(p)}`);
 $('#scope-project').onclick=()=>{$('#project-filter').value=id;renderOverview(true);$('#detail').close();navigate('overview')};
}
function detailDecision(id){const p=list(data?.decisions).find(p=>p.id===id);if(!p)return;showDialog(p.title,`<span class="pill">${esc(p.category||'Coordenação')}${p.projectId?' · '+esc(p.projectId):''}</span><p>${esc(p.description)}</p>${p.owner?`<p>Responsável: ${esc(p.owner)}</p>`:''}${links(p)}${source(p)}`)}
function projectRow(p){const thumb=url(p.thumbUrl);const extra=list(p.links).slice(0,2);return `<article class="project">${thumb?`<img class="thumb" src="${esc(thumb)}" alt="Prévia do projeto ${esc(p.id)}" loading="lazy">`:`<div class="thumb">${icon('home')}</div>`}<div class="project-copy"><h3>${esc(p.id)} | ${esc(p.name)}</h3><p>${esc(p.subtitle||'Projeto e documentos')}</p></div><div class="project-actions">${extra.map((l,i)=>url(l.url)?`<a class="icon-button secondary-link" href="${esc(url(l.url))}" target="_blank" rel="noopener noreferrer" title="${esc(l.label)}" aria-label="${esc(l.label)}">${icon(i?'image':'folder')}</a>`:'').join('')}<button class="icon-button" data-project="${esc(p.id)}" aria-label="Abrir projeto ${esc(p.id)}">${icon('arrow')}</button></div></article>`}
function decisionRow(x){return `<div class="item">${icon('file')}<span class="item-copy"><b>${esc(x.title)}</b><small>${esc([x.projectId,x.category].filter(Boolean).join(' · '))}</small></span><button class="text-button" data-decision="${esc(x.id)}">Ver contexto →</button></div>`}
function autoRows(){return list(data?.automation).map(x=>`<div class="item automation-item">${icon('home')}<span class="item-copy"><b>${esc(x.name)}</b></span>${link({url:x.url,label:'Abrir painel'},'text-button')}</div>`).join('')}
let purchases=null;
const EXTRA_ICONS={
  menu:'M3 6h18M3 12h18M3 18h18',
  check:'M8 5h-4v16h16V5h-4M9 3h6v4H9zM8 14l3 3 5-6',
  brief:'M4 2h12l4 4v16H4zM8 9h8m-8 4h8m-8 4h5',
  arrowUp:'M5 19 19 5M7 5h12v12',
  watch:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  wallet:'M3 7h17v13H3zM3 7V5l13-3v5M21 11h-6v5h6Z'
};
Object.assign(paths,EXTRA_ICONS);
const matchText=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const isActive=x=>!['concluido','concluida','resolvido','resolvida','cancelado','cancelada','cancelled','completed','resolved','done','canceled','fechado','fechada'].includes(matchText(x.status).trim());
function renderOverview(changed=false){
  const selected=$('#project-filter').value, projects=list(data.projects).filter(p=>!selected||p.id===selected);
  $('#project-list').innerHTML=projects.map(projectRow).join('')||'<p class="empty">Nenhuma obra encontrada.</p>';
  const open=list(data.decisions).filter(x=>isActive(x)&&(!selected||x.projectId===selected));
  $('#decisions').innerHTML=open.slice(0,5).map(decisionRow).join('')||'<p class="empty">Sem decisões registradas para esta seleção.</p>';
  const opt={timeZone:'America/Sao_Paulo'};
  const now=new Date(),hour=Number(now.toLocaleTimeString('pt-BR',{...opt,hour:'2-digit',hourCycle:'h23'}));
  $('#day-label').innerHTML=icon('calendar')+esc(now.toLocaleDateString('pt-BR',{...opt,weekday:'long',day:'numeric',month:'long'}));
  const first=String(data.user?.displayName||'').trim().split(' ')[0];
  $('#hello').innerHTML=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+(first?', <em>'+esc(first)+'</em>':'')+'.';
  const args={data,selected,open,loadOperations,refreshData,icon,money,esc,link,isActive,
    showDialog,navigate,forecast,orders:purchases,orderLink,matchText};
  if(changed)window.AgoraMyDay?.filter(selected,open);
  else window.AgoraMyDay?.mount(args);
}
function orderLink(status='',project='',fresh=false){
 const params=new URLSearchParams();
 if(status)params.set('status',status);
 if(project)params.set('obra',project);
 if(fresh)params.set('nova','1');
 return '/compras/'+(params.size?'?'+params:'');
}
async function readOrders(ref){
 const sid=clerk?.session?.id;
 let rows;
 try{
  const token=await clerk.session.getToken();
  if(!token||!sid||clerk.session?.id!==sid||data!==ref)return;
  const res=await fetch('https://agora-apresentacoes.vercel.app/api/purchase-requests',{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error();
  const result=await res.json();
  if(!Array.isArray(result.requests)||result.requests.some(p=>!Array.isArray(p.lines)))throw Error();
  rows=result.requests.flatMap(r=>r.lines.map(line=>({title:line.description,status:line.status,projectId:line.destination?.projectCode,quantity:line.quantity,unit:line.unit,priority:r.priority,created:r.createdAt}))).filter(i=>['requested','quoting','ordered'].includes(i.status));
 }catch{rows=false}
 if(data!==ref||sid!==clerk?.session?.id)return;
 purchases=rows;window.AgoraMyDay?.orders(rows);if(current==='compras')renderOrders();
}
function renderOrders(){
 const host=$('#purchase-board');if(!host)return;
 const statuses=[['requested','Para cotar'],['quoting','Em cotação'],['ordered','A receber']];
 const project=$('#project-filter').value;
 const lines=list(purchases).filter(x=>!project||x.projectId===project);
 host.innerHTML=`<div class="panel-head order-head"><h2>${project?'Obra '+esc(project):'Itens em aberto'}</h2><a class="primary" href="${esc(orderLink('',project,true))}">+ Nova solicitação</a></div>
 ${Array.isArray(purchases)?`<div class="order-grid">${statuses.map(([id,label])=>{
 const items=lines.filter(i=>i.status===id).sort((a,b)=>Number(b.priority==='urgent')-Number(a.priority==='urgent'));
 return `<section class="panel"><div class="panel-head"><h3>${label}</h3><span class="pill">${items.length}</span></div>
 ${items.slice(0,6).map(i=>`<div class="order-row"><b>${esc(i.title)}</b><small>${esc([i.priority==='urgent'?'Urgente':'',i.projectId?'Obra '+i.projectId:'', [i.quantity,i.unit].filter(Boolean).join(' '), date(i.created)].filter(Boolean).join(' · '))}</small></div>`).join('')||'<p class="empty">Sem itens nesta etapa.</p>'}
 <a class="text-button" href="${esc(orderLink(id,project))}">Ver histórico filtrado ↗</a></section>`}).join('')}</div>`:`<p class="empty">${purchases===null?'Consultando solicitações…':'Histórico indisponível. Tente atualizar ou abra o módulo de compras.'}</p>`}
 <div class="detail-links"><a class="outline" href="/compras/">Todas as solicitações ↗</a><a class="outline" href="/inventario/">Ver estoque ↗</a>${project?'<button id="reset-order" class="outline">Mostrar todas as obras</button>':''}</div>`;
 if($('#reset-order'))$('#reset-order').onclick=()=>{$('#project-filter').value='';renderOverview(true);renderOrders()};
}
function bindRh(){
 const wrap=$('.rh-attendance');if(!wrap)return;
 const rows=[...wrap.querySelectorAll('tbody tr')];if(!rows.length)return;
 const ids=[...new Set(rows.map(r=>r.cells[3].textContent))].sort();
 wrap.querySelector('.rh-heading').insertAdjacentHTML('afterend',`<div class="att-filters"><input type="search" aria-label="Pesquisar frequência" placeholder="Pessoa ou atividade" id="att-search"><select aria-label="Obra da frequência" id="att-project"><option value="">Todas as obras</option>${ids.map(i=>`<option>${esc(i)}</option>`).join('')}</select><select aria-label="Turno" id="att-shift"><option value="">Todos os turnos</option><option>Manhã</option><option>Tarde</option><option>Dia</option><option>Sem turno (legado)</option></select></div><p id="att-zero" class="empty" hidden>Sem registros para esta combinação.</p>`);
 const apply=()=>{
   const q=matchText($('#att-search').value.trim()),id=$('#att-project').value,shift=$('#att-shift').value;
   rows.forEach(r=>{r.hidden=(!matchText(r.textContent).includes(q)||!!id&&r.cells[3].textContent!==id||!!shift&&r.cells[2].textContent!==shift)});
   const n=rows.filter(r=>!r.hidden).length;$('#att-zero').hidden=!!n;wrap.querySelector('.pill').textContent=n+' de '+rows.length+' registros';
 };
 wrap.addEventListener('input',apply);wrap.addEventListener('change',apply);
}


function moduleCard(x){return `<article class="panel module-card"><h3>${esc(x.title||x.name)}</h3><p>${esc(x.description||x.subtitle||'')}</p>${links(x)}${source(x)}</article>`}
function renderRh(){
 const f=data?.rhForecast||{}, cards=forecast(f);
 if(f.error)return `<section class="panel rh-forecast" role="alert"><h2>Previsão de RH indisponível</h2><p>Não foi possível consultar o registro de pagamentos do RH.</p><p>Use Atualizar leitura para consultar novamente a fonte única. Valores anteriores não são usados quando a consulta falha.</p></section>`;
 const detail=p=>`<details class="rh-detail"><summary>Ver composição</summary><p>Mão de obra: ${money(p.labor)} · Carro: ${money(p.car)}</p>${p.events.map(e=>`<p>${esc(date(e.date))}: ${e.type==='extra'?'Trabalho extra informado':'Ausência informada'}${e.projectId?' · Obra '+esc(e.projectId):''}. ${esc(e.source)}</p>`).join('')}${p.deductions.map(a=>`<p>− ${money(a.amount)} · ${esc(a.source)}</p>`).join('')}${p.pending.map(a=>`<p class="rh-warning">${money(a.amount)} programado, ainda não descontado. ${esc(a.source)}</p>`).join('')}</details>`;
 function pixView(person) {
   const pix=person.pix;
   if (!person.id || !pix || !pixTypeLabel(pix.type) || typeof pix.last4!=='string' || !/^\d{4}$/.test(pix.last4)) return '';
   const payee=pix.payee===person.name?'':`<small>Favorecido: ${esc(pix.payee)}</small>`;
   return `<div class="rh-pix"><div class="rh-pix-copy"><small>${pixTypeLabel(pix.type)}</small><b>•••• ${esc(pix.last4)}</b>${payee}</div><button type="button" class="outline compact rh-copy-pix" data-person-id="${esc(person.id)}" aria-label="Copiar Pix de ${esc(person.name)}">Copiar Pix</button><span class="rh-pix-status" role="status"></span></div>`;
 }
 const people=new Map(list(f.groups).flatMap(g=>list(g.people)).map(p=>[p.id,p.name]));
 const shiftLabel={manha:'Manhã',tarde:'Tarde',dia:'Dia'};
 const attendance=list(f.attendance).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const attendanceView=`<section class="panel rh-attendance" aria-label="Registros de presença"><div class="rh-heading"><div><h2>Frequência por turno</h2><p>Filtre os registros por pessoa, obra e turno.</p></div><span class="pill">${attendance.length} registro${attendance.length===1?'':'s'}</span></div>${attendance.length?`<div class="rh-table-scroll"><table class="rh-table"><thead><tr><th>Data</th><th>Pessoa</th><th>Turno</th><th>Projeto</th><th>Atividade</th></tr></thead><tbody>${attendance.map(a=>`<tr><td>${esc(date(a.date))}</td><td><b>${esc(people.get(a.personId)||a.personId||'Pessoa não identificada')}</b></td><td>${esc(shiftLabel[a.shift]||'Sem turno (legado)')}</td><td>${esc(a.projectId||'—')}</td><td>${esc(a.activity||'—')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Nenhum registro de presença encontrado na fonte de RH.</p>'}</section>`;
 return `<section class="rh-forecast" aria-label="Previsão das duas próximas sextas"><div class="rh-heading"><div><h2>Próximos pagamentos</h2><p>Base atualizada em ${esc(date(f.asOf))}. Datas calculadas no horário de São Paulo.</p></div><span class="pill">Planejamento de caixa</span></div><div class="rh-grid">${cards.map(c=>`<article class="panel rh-card"><div class="rh-date">SEXTA-FEIRA · ${esc(date(c.paymentDate))}</div><strong class="rh-total">${c.total===null?'Pendente':money(c.total)}</strong><p>${esc(c.group||'Grupo a conferir')} <span class="pill">${esc(c.status)}</span></p><p class="source">Competência: ${esc(date(c.start))} a ${esc(date(c.end))}</p>${c.rows.length?`<div class="rh-table-scroll"><table class="rh-table"><thead><tr><th>Pessoa</th><th>Dias-base</th><th>Extra</th><th>Descontos</th><th>Previsão</th></tr></thead><tbody>${c.rows.map(p=>`<tr class="rh-payment-row"><td><b>${esc(p.name)}</b><small>${money(p.dailyLabor)} / dia${p.dailyCar?' + '+money(p.dailyCar)+' carro':''}</small></td><td data-label="Dias-base">${p.normalDays}</td><td data-label="Extra">${p.extraDays?'+'+p.extraDays:'—'}</td><td data-label="Descontos">${p.discount? '− '+money(p.discount):'—'}</td><td class="rh-payment-total"><b>${p.total===null?'Pendente':money(p.total)}</b>${pixView(p)}</td></tr><tr><td colspan="5">${detail(p)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">A fonte RH ainda não tem os dados necessários para esta previsão.</p>'}${c.notices.map(n=>`<p class="rh-warning">${esc(n)}</p>`).join('')}</article>`).join('')}</div>${attendanceView}<div class="panel rh-notes"><h3>Premissas da previsão</h3>${list(f.notes).map(n=>`<p>${esc(n)}</p>`).join('')||'<p>Valores dependem da conferência da base de RH.</p>'}<p class="source">${esc(f.source||'Fonte RH pendente')}</p>${link({label:'Abrir controles de RH',url:f.sourceUrl})}</div></section>`;
}
let pixCopyInProgress = false;
async function copyPix(button) {
 const status = button.parentElement.querySelector('.rh-pix-status');
 if (pixCopyInProgress) { status.textContent = 'Aguarde a cópia em andamento.'; return; }
 const personId = button.dataset.personId;
 const expected = data?.rhForecast?.groups.flatMap(group => group.people).find(person => person.id === personId)?.pix;
 const sid = clerk?.session?.id, generation = requestId;
 if (!sid || !expected) return;
 const current = () => button.isConnected && clerk?.session?.id === sid && generation === requestId;
 async function load() {
   const token = await clerk.session.getToken();
   if (!token || !current()) throw Error('A sessão mudou. Abra o RH novamente.');
   const response = await fetch(API, {
     method:'POST', headers:{Authorization:'Bearer '+token, 'Content-Type':'application/json'},
     cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(30000),
     body:JSON.stringify({action:'copy-pix', personId})
   });
   if (!response.ok) throw Error('Não foi possível consultar este Pix. Atualize a previsão e tente novamente.');
   const result = await response.json(), pix = result.pix;
   if (result.personId !== personId || typeof pix?.key !== 'string' || !/^\d{11}$/.test(pix.key) ||
       pix.key.slice(-4) !== expected.last4 || pix.type !== expected.type || pix.payee !== expected.payee) {
     throw Error('O cadastro Pix mudou. Atualize a previsão antes de copiar.');
   }
   return pix.key;
 }
 pixCopyInProgress = true;
 button.disabled = true;
 status.textContent = 'Consultando Pix…';
 try {
   await copyPaymentPix({load, current, clipboard:navigator.clipboard, ClipboardItem:window.ClipboardItem});
   if (current()) status.textContent = 'Pix copiado';
 } catch (error) {
   if (current()) status.textContent = error.name === 'NotAllowedError' ? 'Autorize a cópia neste navegador e tente novamente.' :
     (error.name === 'Error' ? error.message : 'Não foi possível copiar. Tente novamente.');
 } finally {
   pixCopyInProgress = false;
   button.disabled = false;
 }
}
function clearRhRefresh(){if(rhRefreshTimer){clearInterval(rhRefreshTimer);rhRefreshTimer=null}}
function startRhRefresh(){clearRhRefresh();if(document.visibilityState!=='visible')return;rhRefreshTimer=setInterval(()=>{if(['overview','financeiro','rh','compras'].includes(current)&&document.visibilityState==='visible'&&data&&!controller)void refreshData().catch(()=>{})},120000)}
function syncFinance(){
 const sel=$('[data-finance-project]');
 if(!sel)return;
 const id=$('#project-filter').value;
 if(id){if(![...sel.options].some(o=>o.value===id))sel.add(new Option(id,id));sel.value=id;}
 applyFinancialFilters(document);
}
function navigate(id){if(!data)return;if(!nav.some(x=>x[0]===id))id='overview';current=id;if(['overview','financeiro','rh','compras'].includes(id))startRhRefresh();else clearRhRefresh();$('#home-overview').hidden=id!=='overview';$('#module-view').hidden=id==='overview';const past=$('#app').dataset.view;$('#app').dataset.view=id;if(id!==past)window.scrollTo(0,0);document.querySelectorAll('#nav button,#fast button').forEach(b=>{b.classList.toggle('active',b.dataset.module===id);b.setAttribute('aria-current',b.dataset.module===id?'page':'false')});
if(id==='faturamento')billing($('#module-view'));else if(id==='links')mountDirectory($('#module-view'),list(moduleData('links').items));
else if(id!=='overview'){const m=moduleData(id);let body='';if(id==='rh')body=renderRh();else if(id==='financeiro')body=renderFinancial(data.financialConsolidated,financialPeriod);else if(id==='compras')body='<div id="purchase-board">Consultando…</div>';else if(id==='projetos')body=`<div class="panel">${list(data.projects).map(projectRow).join('')}</div>`;else if(id==='automacao')body=`<div class="panel">${autoRows()}</div>`;else if(id==='coordenacao')body=`<div class="panel">${list(data.decisions).filter(isActive).map(decisionRow).join('')||'<p class="empty">Nenhuma pendência carregada.</p>'}</div>`;const items=list(m.items);if(id!=='rh')body+=`<div class="module-grid">${items.map(moduleCard).join('')}</div>`;if(id!=='rh')body+=links(m);if(!items.length&&!body.replace(/<[^>]+>/g,'').trim())body='<p class="empty">Esta área ainda não tem registros consolidados no Dashboard.</p>';$('#module-view').innerHTML=`<h1 class="module-title">${esc(nav.find(x=>x[0]===id)[1])}</h1><p class="module-intro">${esc(m.description||'Documentos e acessos reunidos por projeto.')}</p>${body}`;}
if(id==='compras') renderOrders();if(id==='rh') bindRh();if(id==='financeiro')syncFinance();$('#updated').textContent=id==='rh'?`Base de RH atualizada em ${date(data.rhForecast?.asOf)} · Previsão, sujeita à conferência.`:`Consultado em ${new Date().toLocaleString('pt-BR')} · Cada fonte mantém sua data de revisão.`;closeMenu();if(location.hash!==`#${id}`)history.replaceState(null,'',`#${id}`);}
function render(){$('#refresh').disabled=false;const selected=$('#project-filter').value;$('#display-name').textContent=data.user?.displayName||'Master';$('#project-filter').innerHTML='<option value="">Todas as obras</option>'+list(data.projects).map(p=>`<option value="${esc(p.id)}">${esc(p.id+' · '+p.name)}</option>`).join('');$('#project-filter').value=Array.from($('#project-filter').options).some(x=>x.value===selected)?selected:'';$('#updated').textContent=`Base consultada em ${date(data.meta?.asOf)} · Atualização por consulta às fontes.`;$('#updated').title=data.meta?.sourcesCoverage||'';purchases=null;renderOverview();readOrders(data);navigate(location.hash.slice(1)||'overview');}
function closeMenu(){$('#sidebar').hidden=true;$('#nav-shade').hidden=true;$('#mobile-menu').setAttribute('aria-expanded','false')}
async function loadOperations(){const sid=clerk?.session?.id;if(!sid)throw Error("Sessão encerrada.");const token=await clerk.session.getToken();if(!token||clerk.session?.id!==sid)throw Error("Sessão encerrada.");const res=await fetch("https://agora-apresentacoes.vercel.app/api/operations",{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(45000)});if(!res.ok||clerk.session?.id!==sid)throw Error("Consulta indisponível.");return res.json()}
async function refreshData(){
 if(refreshPromise)return refreshPromise;
 const sid=clerk?.session?.id,rid=requestId,refreshRun=refreshGeneration;
 if(!sid||!data)return sessionChanged(true);
 refreshPromise=(async()=>{
  $('#refresh').disabled=true;
  try{
   const token=await clerk.session.getToken();
   if(!token||clerk.session?.id!==sid||rid!==requestId)throw Error('Sessão encerrada.');
   const res=await fetch(API,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(45000)});
   if(clerk.session?.id!==sid||rid!==requestId)return;
   if(res.status===401||res.status===403){await sessionChanged(true);return;}
   if(!res.ok)throw Error('Consulta indisponível');
   const fresh=await res.json();
   if(clerk.session?.id!==sid||rid!==requestId)return;
   const fields=['[data-finance-project]','[data-finance-search]','[data-finance-status]','#att-shift','#att-project','#att-search'];
   const state=fields.map(key=>[key,$(key)?.value,document.activeElement===$(key)]);
   const visible=new Set([...document.querySelectorAll('#module-view details[open]')].map(d=>d.closest('.rh-card')?d.closest('tr')?.previousElementSibling?.querySelector('b')?.textContent+'|'+d.closest('.rh-card').querySelector('.rh-date')?.textContent:d.querySelector('summary')?.textContent));
   data=fresh;render();
   for(const [key,value,focus] of state){const el=$(key);if(!el||value===undefined)continue;el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));if(focus)el.focus({preventScroll:true})}
   document.querySelectorAll('#module-view details').forEach((d,i)=>{d.open=visible.has(d.closest('.rh-card')?d.closest('tr')?.previousElementSibling?.querySelector('b')?.textContent+'|'+d.closest('.rh-card').querySelector('.rh-date')?.textContent:d.querySelector('summary')?.textContent)});
  }catch(e){if(clerk.session?.id===sid&&rid===requestId&&data){const note=$('#day-warning');if(note){note.hidden=false;note.textContent='Falha na atualização. Exibindo a última leitura disponível.'}$('#updated').textContent='Não foi possível atualizar agora. Exibindo a última consulta; confira as datas das fontes.';}throw e;}
  finally{if(refreshRun===refreshGeneration){refreshPromise=null;if(rid===requestId)$('#refresh').disabled=false;}}
 })();return refreshPromise;
}
document.addEventListener('change',e=>{if(e.target.id==='finance-period'){financialPeriod=e.target.value;navigate('financeiro')}});
function purge(){refreshGeneration++;refreshPromise=null;clearRhRefresh();window.AgoraMyDay?.clear();requestId++;controller?.abort();controller=null;data=null;$('#app').hidden=true;$('#gate').hidden=false;$('#detail').close();['#project-list','#decisions','#module-view','#detail-content','#project-filter','#display-name','#hello','#day-label'].forEach(x=>$(x).replaceChildren());purchases=null;$('#updated').textContent='';$('#updated').title='';financialPeriod='next7days';closeMenu()}
function gate(message,buttons=[]){$('#gate-message').textContent=message;$('#gate-actions').innerHTML=buttons.map(([action,label])=>`<button class="outline" data-auth="${action}">${esc(label)}</button>`).join('')}
function loginReturn(){const section=location.hash.slice(1);return nav.some(([id])=>id===section)?RETURN+'#'+section:RETURN}
function login(){if(signInMounted)return;signInMounted=true;clerk.mountSignIn($('#sign-in'),{forceRedirectUrl:loginReturn(),appearance:{variables:{colorPrimary:'#b99754',colorBackground:'#1b1e1d',colorText:'#eee9df',colorInputBackground:'#111413',colorInputText:'#eee9df'},elements:{footerAction:{display:'none'}}}})}
async function sessionChanged(force=false){const sid=clerk?.session?.id||null;if(!force&&sessionId===sid&&data)return;if(!force&&sessionId===sid&&controller)return;purge();sessionId=sid;if(!sid){gate('Entre com a conta Master da Ágora.');login();return}if(signInMounted){clerk.unmountSignIn($('#sign-in'));signInMounted=false}gate('Conferindo autorização Master…');const rid=requestId;controller=new AbortController();try{const token=await clerk.session.getToken();if(!token)throw Error('Sua sessão expirou. Entre novamente.');const res=await fetch(API,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal});if(rid!==requestId||clerk.session?.id!==sid)return;if(res.status===403){gate('Este Dashboard é exclusivo da conta Master.',[['logout','Trocar de conta']]);return}if(res.status===401){gate('Sua sessão não pôde ser validada.',[['logout','Entrar novamente'],['retry','Tentar novamente']]);return}if(!res.ok)throw Error('Não foi possível consultar as informações. Tente novamente.');const result=await res.json();if(rid!==requestId||clerk.session?.id!==sid)return;data=result;render();$('#gate').hidden=true;$('#app').hidden=false;}catch(e){if(e.name!=='AbortError'&&rid===requestId){gate(e.message||'Falha ao abrir o Dashboard.',[['retry','Tentar novamente'],['logout','Trocar de conta']]);}}finally{if(rid===requestId)controller=null}}
function script(src,attrs={}){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.crossOrigin='anonymous';for(const [k,v]of Object.entries(attrs))s.setAttribute(k,v);s.onload=resolve;s.onerror=()=>reject(Error('Não foi possível carregar o login. Verifique sua conexão.'));document.head.append(s)})}
async function boot(){try{await script('https://cdn.jsdelivr.net/npm/@clerk/ui@1/dist/ui.browser.js');await script('https://cdn.jsdelivr.net/npm/@clerk/clerk-js@6/dist/clerk.browser.js',{'data-clerk-publishable-key':PK});if(typeof window.__internal_ClerkUICtor!=='function')throw Error('A tela de login não carregou. Atualize a página.');clerk=window.Clerk;await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},signInForceRedirectUrl:loginReturn(),localization:{locale:'pt-BR',formButtonPrimary:'Continuar',formFieldLabel__username:'Usuário',formFieldLabel__password:'Senha',signIn:{start:{title:'Entrar no Dashboard',subtitle:'Acesso exclusivo ao Master'}}}});clerk.addListener(()=>{if((clerk.session?.id||null)!==sessionId)void sessionChanged()});await sessionChanged();}catch(e){gate(e.message,[['reload','Atualizar página']])}}
async function logout(){purge();gate('Encerrando sessão…');try{await clerk.signOut({redirectUrl:RETURN})}catch{gate('Não foi possível sair. Tente novamente.',[['logout','Sair da conta']])}}
$('#nav').innerHTML=nav.map(([id,title,i])=>`<button data-module="${id}">${icon(i)}<span>${title}</span></button>`).join('');$('#fast').innerHTML=[['overview','Hoje','home'],['projetos','Obras','folder'],['financeiro','Financeiro','wallet'],['rh','Equipe','people'],['compras','Compras','cart']].map(([id,title,i])=>`<button data-module="${id}">${icon(i)}<span>${title}</span></button>`).join('');
$('#find').innerHTML=icon('search');$('#agenda').innerHTML=icon('calendar');$('#mobile-menu').innerHTML=icon('menu');
$('#brief').innerHTML=icon('brief')+'Resumo do dia';$('#brief').onclick=()=>window.AgoraMyDay?.brief();
$('#dismiss').onclick=$('#nav-shade').onclick=()=>{closeMenu();$('#mobile-menu').focus()};
$('#mobile-menu').onclick=()=>{$('#nav-shade').hidden=$('#sidebar').hidden=false;$('#mobile-menu').setAttribute('aria-expanded','true');$('#dismiss').focus()};
document.addEventListener('keydown',e=>{
 if(!$('#sidebar').hidden){
   if(e.key==='Escape')$('#dismiss').click();
   if(e.key==='Tab'&&e.shiftKey&&e.target===$('#dismiss')){e.preventDefault();$('#logout').focus()}
   else if(e.key==='Tab'&&!e.shiftKey&&e.target===$('#logout')){e.preventDefault();$('#dismiss').focus()}
 }
 if(e.key==='/'&&data&&!$('#detail').open&&$('#sidebar').hidden&&!e.target.matches('input,select,textarea')){e.preventDefault();$('#find').click()}
});
$('#agenda').onclick=()=>{if(data)window.AgoraMyDay?.calendar()};
$('#find').onclick=()=>{
 if(!data)return;
 showDialog('Pesquisar na Ágora','<input id="search" type="search" autocomplete="off" aria-label="Pesquisar" placeholder="Obra, tarefa, fornecedor ou área"><div id="hits" aria-live="polite"></div>');
 const field=$('#search');field.focus();
 function search(){
   const words=matchText(field.value).trim().split(/\s+/).filter(Boolean),out=[];
   const add=(title,desc,action,id,more='')=>{
    if(!words.every(w=>matchText([title,desc,more].join(' ')).includes(w)))return;
    out.push(`<button class="result" data-${action}="${esc(id)}">${esc(title)}<small>${esc(desc)}</small></button>`);
   };
   for(const p of list(data.projects))add(p.id+' · '+p.name,'Obra','project',p.id,p.subtitle);
   for(const x of list(data.decisions).filter(isActive))add(x.title,'Decisão · '+(x.projectId||'Ágora'),'decision',x.id,x.description);
   for(const x of list(data.workday?.items).filter(isActive))add(x.title,'Tarefa · '+(x.projectId||'Ágora'),'task-hit',x.id,[x.description,x.nextAction,x.owner].join(' '));
   for(const x of list(data.financialConsolidated?.periods?.next7days?.items))add(x.payee||x.title,'Financeiro · '+date(x.dueDate),'module','financeiro',x.title);
   for(const x of list(purchases))add(x.title,'Compras · '+(x.projectId||'Geral'),'module','compras',x.status);
   for(const [id,title] of nav)add(title,'Área da empresa','module',id,moduleData(id).description);
   $('#hits').innerHTML=out.join('')||'<p class="empty">Sem resultados para esses termos.</p>';
 }
 field.oninput=search;search();
 $('#hits').onclick=e=>{const b=e.target.closest('[data-task-hit]');if(b)window.AgoraMyDay?.detail(b.dataset.taskHit)};
};


document.addEventListener('click',e=>{const copy=e.target.closest('.rh-copy-pix');if(copy){void copyPix(copy);return}const b=e.target.closest('[data-module],[data-project],[data-decision],[data-auth]');if(!b)return;if(b.dataset.auth){const action=b.dataset.auth;if(action==='logout')void logout();else if(action==='retry')void sessionChanged(true);else location.reload();return}if(!data)return;if(b.dataset.module){$('#detail').close();navigate(b.dataset.module)}else if(b.dataset.project)detailProject(b.dataset.project);else if(b.dataset.decision)detailDecision(b.dataset.decision)});
$('#logout').onclick=logout;$('#close-detail').onclick=()=>$('#detail').close();$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){const r=$('#detail').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#detail').close()}});
$('#project-filter').onchange=()=>data&&renderOverview(true);$('#refresh').onclick=()=>void refreshData().catch(()=>{});document.addEventListener('click',e=>{if(e.target.closest('#detail [data-module]'))$('#detail').close()});window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)));window.addEventListener('pageshow',e=>{if(e.persisted&&clerk)void sessionChanged(true);if(e.persisted&&['overview','financeiro','rh','compras'].includes(current))startRhRefresh()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&clerk){if(['overview','financeiro','rh','compras'].includes(current)&&data&&!controller)void refreshData().catch(()=>{});if(['overview','financeiro','rh','compras'].includes(current))startRhRefresh()}else clearRhRefresh()});setInterval(async()=>{if(data&&clerk){try{if(!clerk.session||!await clerk.session.getToken())await sessionChanged(true)}catch{purge();gate('Sua sessão expirou.',[['logout','Entrar novamente']])}}},60000);void boot();
})();
