(()=>{
'use strict';
const all=v=>Array.isArray(v)?v:[];
const local=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
const stamp=x=>{const s=String(x||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s?s:''};
const label=v=>stamp(v)?stamp(v).slice(5).split('-').reverse().join('/'):'Sem data';
const nameOf={leandro:'Leandro',agente:'Coordenação',fornecedor:'Fornecedor',conferencia:'Conferência'};
const dateOf=x=>x.category==='agenda-diaria'&&stamp(x.subtitle)||stamp(x.date);
const day=v=>v?Math.round(Date.parse(v)/86400000):Infinity;
const amount=rows=>rows.length&&rows.every(x=>Number.isFinite(x.amount))?rows.reduce((v,x)=>v+Math.round(100*x.amount),0)/100:null;
const $=s=>document.querySelector(s);
const root=()=>$('#my-day');
let generation=0,active=null,scope='',who='',take=5,picked=false;
function mount({data,selected,open,icon,money,esc,link,showDialog,forecast,loadOperations,orders,orderLink,matchText,isActive,navigate,refreshData}){
 const run=++generation,host=root(),today=local.format(new Date());
 const work=data.workday,meta=work?.meta||{},fc=data.financialConsolidated,p=fc?.periods?.next7days;
 const clean=all(work?.items).filter(isActive);
 const urgent=x=>['urgent','urgente','alta','high','critica','p0','p1','imediata'].includes(matchText(x.priority));
 const previous=x=>dateOf(x)&&dateOf(x)<today;
 const now=x=>dateOf(x)===today;
 const coming=x=>dateOf(x)>today&&day(dateOf(x))<=day(today)+6;
 const due=x=>x===today?'Hoje':day(x)===day(today)+1?'Amanhã':label(x);
 const rank=x=>now(x)?0:previous(x)?1:urgent(x)?2:coming(x)?3:4;
 const sort=(a,b)=>rank(a)-rank(b)||Number(urgent(b))-Number(urgent(a))||day(dateOf(a))-day(dateOf(b));
 const keep=x=>!selected||x.projectId===selected;
 const bases=()=>clean.filter(keep).sort(sort);
 const filterRows=()=>bases().filter(x=>!who||(who==='outros'?!Object.hasOwn(nameOf,x.waitingFor):who===x.waitingFor));
 const listPay=()=>all(p?.items).filter(keep).filter(x=>!['cancelled','paid'].includes(x.status)).sort((a,b)=>String(a.dueDate).localeCompare(String(b.dueDate)));
 const payroll=data.rhForecast&&!data.rhForecast.error?forecast(data.rhForecast):[];
 const selection=()=>selected?'Obra '+selected:'Todas as obras';
 const collate=x=>[x.projectId?'Obra '+x.projectId:'Ágora',x.owner||nameOf[x.waitingFor]].filter(Boolean).join(' · ');
 const textMoney=v=>Number.isFinite(v)?money(v):'A conferir';
 const hero=(id,ic,label,value,sub,attr='')=>`<button class="stat" id="${id}" ${attr}><span class="stat-top">${icon(ic)}${esc(label)}${icon('arrowUp')}</span><strong>${esc(value)}</strong><span class="stat-sub">${esc(sub)}</span></button>`;
 const lastPlan=clean.filter(x=>x.category==='agenda-diaria'&&stamp(x.subtitle)&&x.subtitle<=today).map(x=>x.subtitle).sort().at(-1);
 const warn=meta.queueError||!work?'Não foi possível carregar toda a fila. Confira a última revisão antes de agir.':lastPlan&&lastPlan<today?'Último planejamento em '+label(lastPlan)+'. A agenda de hoje ainda não consta na base. Confira as datas anteriores.':!lastPlan&&stamp(meta.asOf)&&stamp(meta.asOf)<today?'Última revisão em '+label(meta.asOf)+'. Confira as pendências anteriores.':'';
 host.innerHTML=`<div class="stat-grid" id="stats"></div><div id="day-warning" class="notice" role="status" ${warn?'':'hidden'}>${esc(warn)}</div>
 <div class="twin focus">
   <section class="panel agenda-panel" id="today-panel">
    <div class="panel-head"><h2>Minha agenda</h2>
     <select id="who" aria-label="Aguardando quem"><option value="">Aguardando quem?</option>${Object.entries(nameOf).map(([id,n])=>`<option value="${id}">${n}</option>`).join('')}<option value="outros">Outros</option></select>
    </div>
    <div class="seg" id="scopes" aria-label="Período das tarefas"></div>
    <div id="tasks" aria-live="polite"></div>
    <div class="panel-end"><button id="more-day" class="text-button"></button><button class="text-button" id="day-calendar">Abrir agenda →</button></div>
   </section>
   <section class="panel pay-panel"><div class="panel-head"><h2>Próximos pagamentos</h2><button class="text-button" data-module="financeiro">Financeiro →</button></div><div id="due"></div></section>
 </div>
 <div class="twin follow">
   <section class="panel"><div class="panel-head"><h2>Solicitações de compras</h2><a id="new-order" class="text-button">+ Solicitar</a></div><div id="orders"></div></section>
   <section class="panel"><div class="panel-head"><h2>Equipe e RH</h2><button class="text-button" data-module="rh">Ver equipe →</button></div><div id="staff"></div></section>
 </div>
 <details id="ops" class="panel ops"><summary>Conferência de despesas e serviços <span id="ops-short">Consultando…</span></summary><div id="ops-body"></div><p class="source" id="source-meta"></p><button class="text-button" id="retry-op">Atualizar consulta ↻</button></details>`;
 $('#who').value=who;
 $('#who').onchange=e=>{who=e.target.value;take=5;drawTasks()};
 $('#more-day').onclick=()=>{take=take===5?Infinity:5;drawTasks()};
 $('#day-calendar').onclick=calendar;
 $('#source-meta').textContent=['Fila revisada em '+label(meta.asOf),'Atualização da fila em '+label(meta.queueUpdatedAt),meta.coverage].filter(Boolean).join(' · ');
 function stats(){
   const tasks=bases(),from=tasks.filter(previous).length,n=tasks.filter(now).length;
   const confirmed=listPay().filter(x=>x.status==='confirmed'),sum=amount(confirmed);
   const orderRows=all(orders).filter(keep),pending=orderRows.filter(x=>x.status==='requested').length;
   const next=payroll[0];
   $('#stats').innerHTML=hero('stat-tasks','check','Tarefas de hoje',!work?'Indisponível':String(n).padStart(2,'0'),from?from+(from===1?' tarefa anterior':' tarefas anteriores'):tasks.length+' na fila de trabalho')+
   hero('stat-bills','wallet','A pagar · 7 dias',sum==null?(p&&fc.coverage?.status!=='unavailable'?'Sem valor':'Indisponível'):money(sum),confirmed.length?confirmed.length+(confirmed.length===1?' lançamento confirmado':' lançamentos confirmados'):'Sem confirmação na base','data-module="financeiro"')+
   hero('stat-rh','people','Próxima folha',next?textMoney(next.total):'Indisponível',next?'Previsão geral · '+label(next.paymentDate):'Conferir a base de RH','data-module="rh"')+
   hero('stat-orders','cart','Compras em aberto',Array.isArray(orders)?String(orderRows.length).padStart(2,'0'):orders===null?'…':'Indisponível',Array.isArray(orders)?pending+' para cotar · '+orderRows.filter(x=>x.status==='ordered').length+' a receber':'Consultar solicitações','data-module="compras"');
   $('#stat-tasks').onclick=()=>{who=$('#who').value='';picked=true;scope=n?'today':'all';take=5;drawTasks();$('#today-panel').scrollIntoView({block:'start'})};
 }
 function drawTasks(){
   const rows=filterRows(),counts=[['today','Hoje',rows.filter(now)],['past','Anteriores',rows.filter(previous)],['week','Próximos dias',rows.filter(coming)],['all','Todas',rows]];
   if(!scope||!picked)scope=counts.find(x=>x[2].length)?.[0]||'all';
   $('#scopes').innerHTML=counts.map(([key,l,g])=>`<button data-scope="${key}" aria-pressed="${scope===key}">${l} <span>${g.length}</span></button>`).join('');
   const visible=counts.find(c=>c[0]===scope)[2];
   const extra=(scope==='today'&&rows.some(previous))?' Confira também as datas anteriores.':'';
   $('#tasks').innerHTML=visible.slice(0,take).map(x=>`<button class="task" data-task="${esc(x.id)}">
   <i class="dot ${urgent(x)||previous(x)?'hot':''}"></i><span><b>${esc(x.title)}</b><small>${esc(collate(x))}</small></span>
   <span class="badge ${urgent(x)||previous(x)?'hot':''}">${urgent(x)&&now(x)?'Prioridade':esc(due(dateOf(x)))}</span>${icon('arrow')}</button>`).join('')||`<p class="empty">Nenhuma tarefa nesta seleção.${extra}</p>`;
   $('#more-day').hidden=visible.length<=5;$('#more-day').textContent=take===5?'Ver mais '+(visible.length-5):'Mostrar menos';
 }
 $('#scopes').onclick=e=>{const btn=e.target.closest('[data-scope]');if(btn){picked=true;scope=btn.dataset.scope;take=5;drawTasks();$('#scopes [aria-pressed="true"]').focus({preventScroll:true})}};
 $('#tasks').onclick=e=>{const b=e.target.closest('[data-task]');if(b)detail(b.dataset.task)};
 function detail(id){
   const x=clean.find(a=>a.id===id);if(!x)return;
   showDialog(x.title,`<div class="detail-tags"><span class="pill">${esc(collate(x))}</span><span class="pill">${esc(dateOf(x)?due(dateOf(x)):'Sem prazo definido')}</span></div><p>${esc(x.description)}</p>
    <section class="next"><h3>Próxima ação</h3><p>${esc(x.nextAction||'A definir')}</p></section>
    <p>Aguardando ${esc(nameOf[x.waitingFor]||x.owner||'definição de responsável')}${x.date?' · Prazo original em '+label(x.date):''}</p>
    <p class="source">${esc(x.source||'Fila de trabalho')} · Revisão em ${label(x.asOf||meta.asOf)}</p>
    ${link({url:x.sourceUrl,label:'Consultar fonte'})}`);
 }
 function pay(){
   const rows=listPay(),back=all(fc?.overdue).filter(keep),unknown=all(fc?.unknown).filter(keep);
   const show=rows.slice(0,4);
   $('#due').innerHTML=`<div class="period">Próximos 7 dias · ${esc(selection())}</div>`+
    show.map((x,n)=>`<button class="pay-row" data-pay="${n}"><span class="date-box">${label(x.dueDate)}</span><span><b>${esc(x.payee||x.title)}</b><small>${esc(x.projectId||'Geral')} · ${x.status==='confirmed'?'Confirmado':'A conferir'}</small></span><strong>${esc(textMoney(x.amount))}</strong></button>`).join('')+
    (!rows.length?`<p class="empty">${p&&fc.coverage?.status!=='unavailable'?'Sem lançamentos datados nesta seleção.':'Fonte financeira indisponível.'}</p>`:'')+
    `<button data-module="financeiro" class="pay-review">${icon('watch')}<span>${back.length?back.length+(back.length===1?' data anterior · ':' datas anteriores · '):''}${unknown.length?unknown.length+' sem data ou valor · ':''}${rows.length>4?'Ver '+rows.length+' no período':'Conferir fontes'}</span>${icon('arrow')}</button>
    <small class="coverage">${esc(fc?.coverage?.status==='unavailable'?'Fonte financeira indisponível.':fc?.coverage?.note||'Consulte a cobertura no Financeiro.')}</small>`;
   $('#due').onclick=e=>{const b=e.target.closest('[data-pay]');if(!b)return;
    const x=show[Number(b.dataset.pay)];showDialog(x.payee||x.title,`<h3>${esc(x.title)}</h3><p>${esc(textMoney(x.amount))} · ${label(x.dueDate)} · ${x.status==='confirmed'?'A pagar confirmado':'Pagamento a conferir'}</p><p>${esc(x.description||'')}</p><p class="source">${esc(x.source)} · ${label(x.asOf)}</p>${link({url:x.sourceUrl,label:'Abrir documento'})}<button data-module="financeiro" class="outline">Abrir financeiro →</button>`)};
 }
 function staff(){
  $('#staff').innerHTML=`<div class="period">Projeção geral · duas próximas sextas</div>`+
  (payroll.map(c=>`<button class="pay-row" data-module="rh"><span class="date-box">${label(c.paymentDate)}</span><span><b>${esc(c.group||'Base pendente')}</b><small>${esc(c.status)} · ${c.rows.length} na equipe</small></span><strong>${esc(textMoney(c.total))}</strong></button>`).join('')||'<p class="empty">Previsão indisponível. Confira a base do RH.</p>')+
  `<small class="coverage">A folha é uma previsão separada das contas a pagar.</small>`;
 }
 function purchase(){
  const rows=all(orders).filter(keep);
  $('#new-order').href=orderLink('',selected,true);
  $('#orders').innerHTML=Array.isArray(orders)?`<div class="stages">${[['requested','Para cotar'],['quoting','Em cotação'],['ordered','A receber']].map(([key,label])=>`<a href="${esc(orderLink(key,selected))}"><b>${rows.filter(x=>x.status===key).length}</b>${label}</a>`).join('')}</div><button class="text-button" data-module="compras">Acompanhar itens →</button>`:
   `<p class="empty">${orders===null?'Consultando pedidos…':'Histórico indisponível.'}</p><button class="text-button" data-module="compras">Abrir compras →</button>`;
 }
 function calendar(){
   const items=bases().filter(x=>dateOf(x)).map(x=>({...x,when:dateOf(x),kind:'Tarefa'}));
   for(const x of all(data.agenda).filter(keep).filter(isActive))if(!x.id||!items.some(t=>t.id===x.id))items.push({...x,when:stamp(x.date),kind:'Agenda'});
   const payRows=listPay().map(x=>({title:[x.payee||x.title,textMoney(x.amount)].join(' · '),when:stamp(x.dueDate),kind:x.status==='confirmed'?'A pagar':'A conferir',mod:'financeiro'}));
   if(!selected)payroll.forEach(x=>payRows.push({title:x.group||'Folha de pagamento',kind:'Previsão RH',when:x.paymentDate,mod:'rh'}));
   const sorted=[...items,...payRows].sort((a,b)=>(a.when||'9999').localeCompare(b.when||'9999'));
   const groups=[...new Set(sorted.map(x=>x.when))];
   showDialog('Agenda da empresa',`<p>${esc(selection())} · Compromissos, tarefas com data e pagamentos dos próximos 7 dias.</p>`+
    (groups.map(d=>`<h3 class="kicker">${esc(due(d))}</h3>`+sorted.filter(x=>x.when===d).map(x=>x.mod?`<button class="result" data-module="${x.mod}">${esc(x.title)}<small>${x.kind}</small></button>`:x.kind==='Tarefa'?`<button class="result" data-calendar="${esc(x.id)}">${esc(x.title)}<small>${esc(collate(x))}</small></button>`:`<article class="result">${esc(x.title)}<small>${esc(x.description)}</small>${link(x,'text-button')}${all(x.links).map(l=>link(l,'text-button')).join('')}</article>`).join('')).join('')||'<p class="empty">Nenhum compromisso datado nesta seleção.</p>'));
   document.querySelectorAll('[data-calendar]').forEach(b=>b.onclick=()=>detail(b.dataset.calendar));
 }
 function brief(){
   const rows=bases(),lines=['*Ágora · '+label(today)+' · '+selection()+'*'];
   const add=(title,group,fn)=>{if(group.length)lines.push('','*'+title+'*',...group.map(x=>'• '+fn(x)))};
   const task=x=>[(x.projectId?x.projectId+' · ':'')+x.title,x.nextAction,x.owner].filter(Boolean).join(' — ');
   add('Hoje',rows.filter(now),task);add('Datas anteriores a revisar',rows.filter(previous),x=>label(dateOf(x))+' · '+task(x));
   add('Sem prazo, com prioridade',rows.filter(x=>!dateOf(x)&&urgent(x)),task);
   add('Decisões',open.filter(x=>!rows.some(t=>t.id===x.id||t.title===x.title)),x=>[x.projectId,x.title].filter(Boolean).join(' · '));
   const bills=listPay().filter(x=>x.dueDate===today);
   add('Vencimentos de hoje',bills,x=>[x.payee||x.title,textMoney(x.amount),x.status==='confirmed'?'confirmado':'a conferir'].join(' · '));
   add('Compromissos de hoje',all(data.agenda).filter(keep).filter(isActive).filter(x=>stamp(x.date)===today&&!rows.some(t=>t.id===x.id||t.title===x.title)),x=>x.title);
   if(!selected)add('Previsão de RH',payroll.filter(x=>x.paymentDate===today),x=>[x.group||'Folha',textMoney(x.total)].join(' · '));
   add('Compras urgentes',all(orders).filter(keep).filter(x=>x.priority==='urgent'),x=>[x.projectId,x.title].filter(Boolean).join(' · '));
   if(lines.length===1)lines.push('Sem prioridades identificadas nas fontes disponíveis para hoje.');
   if(warn)lines.push('',warn);
   if(fc?.coverage?.note)lines.push('',fc.coverage.note);if(!Array.isArray(orders)||!p||fc?.coverage?.status==='unavailable')lines.push('Há fontes indisponíveis ou em consulta.');
   lines.push('','Confira os registros originais antes de pagar.');
   showDialog('Resumo do dia','<p>Revise o texto antes de compartilhar. Você pode editá-lo aqui.</p><textarea id="message" aria-label="Resumo editável"></textarea><div class="detail-links"><button id="copy-brief" class="primary">Copiar resumo</button><span id="copy-note" role="status"></span></div>');
   const input=$('#message');input.value=lines.join('\n');
   $('#copy-brief').onclick=async()=>{const info=$('#copy-note');try{await navigator.clipboard.writeText(input.value);info.textContent='Resumo copiado.'}catch{input.select();info.textContent='Texto selecionado. Use a opção Copiar.'}};
 }
 async function operations(){
   const status=$('#ops-short'),box=$('#ops-body'),retry=$('#retry-op');retry.disabled=true;
   try{
    const result=await loadOperations();if(run!==generation)return;
    const exp=result?.expenses,services=all(result?.services);
    status.textContent=(exp?String(exp.pending??'—')+' pendentes · '+String(exp.blocked??'—')+' bloqueadas':'Despesas indisponíveis')+' · '+(services.length?services.filter(s=>s.status==='ok').length+'/'+services.length+' serviços ativos':'Serviços sem leitura');
    box.innerHTML=`<div><h3>Despesas · empresa</h3><p>${exp?esc([exp.total+' recebidas',exp.reviewed+' conferidas'].join(' · ')):'Consulta indisponível'}</p>${all(exp?.items).map(x=>`<details><summary>${esc([x.obra,x.fornecedor,x.stage].filter(Boolean).join(' · '))}</summary><p>${esc(textMoney(x.valor_total))} · ${esc(x.reason||x.blocked||'Conferir na fonte')}</p></details>`).join('')}<a class="text-button" href="/sistema/?area=despesas">Ver histórico de despesas ↗</a></div><div><h3>Serviços</h3>${services.map(s=>`<p>${esc(s.label)} · ${esc(({ok:'Disponível',attention:'Atenção',unavailable:'Indisponível'})[s.status]||'Não verificado')} · ${label(s.checkedAt)}<small>${esc(s.detail)}</small>${link({url:s.url,label:'Consultar'},'text-button')}</p>`).join('')}</div>`;
   }catch{if(run===generation){status.textContent='Não foi possível atualizar despesas e serviços.';box.replaceChildren()}}
   finally{if(run===generation)retry.disabled=false}
 }
 $('#retry-op').onclick=operations;
 function draw(){stats();drawTasks();pay();staff();purchase()}
 active={calendar,brief,detail,orders(v){orders=v;stats();purchase()},filter(v,o){selected=v;open=o;scope='';picked=false;take=5;draw()}};
 draw();void operations();
}
window.AgoraMyDay={mount,clear(){generation++;scope=who='';picked=false;take=5;active=null;root()?.replaceChildren()},orders:v=>active?.orders(v),filter:(v,o)=>active?.filter(v,o),detail:v=>active?.detail(v),brief:()=>active?.brief(),calendar:()=>active?.calendar()};
})();


