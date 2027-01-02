// Histórico privado do Faz Tudo. Apenas a sessão atual mantém dados do atendimento na memória.
const icons={
  plus:'M12 5v14M5 12h14',house:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',
  box:'M4 8h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1M8 8V5h8v3M3 13h18m-10-1v3h2v-3',
  clock:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M12 7v5l3 2',
  shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 12l3 3 5-6',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
  pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0M15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  search:'M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0M15 15l6 6',
  out:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',arrow:'M9 5l7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
  edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
  print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  camera:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  close:'M6 6l12 12M18 6 6 18',check:'M4 12l5 5L20 6',
  refresh:'M4 10a8 8 0 1 1 1 7M4 4v6h6',note:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
  person:'M16 8a4 4 0 1 0-8 0 4 4 0 0 0 8 0M4 21a8 7 0 0 1 16 0',
  ring:'M12 3v3M4 7l2 2M2 14h3m14 0h3m-4-5 2-2M9 19h6M7 16a6 6 0 1 1 10 0',
  layers:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5'
};
const ico=k=>`<svg aria-hidden="true" class="mi" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const dateBR=d=>d?d.split('-').reverse().join('/'):'';
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
const gap=d=>Math.round((Date.parse(d)-Date.parse(today()))/86400000);
const byDate=(x,y)=>y.date.localeCompare(x.date)||y.createdAt.localeCompare(x.createdAt);
const due=v=>v.status!=='Concluído'&&v.followUp;
const covered=v=>v.warranty&&v.warranty>=today();
const btn=(a,icon,label,id='',kind='')=>`<button type="button" class="mb ${kind}" data-act="${a}" data-id="${esc(id)}">${icon?ico(icon):''}${esc(label)}</button>`;
const iconBtn=(a,i,t,id='')=>`<button type="button" class="mb icbtn" data-act="${a}" data-id="${esc(id)}" title="${esc(t)}" aria-label="${esc(t)}">${ico(i)}</button>`;
const mark=(text,cls='')=>`<span class="badge ${cls}">${esc(text)}</span>`;
const dateNote=d=>gap(d)<0?'Atrasado · '+dateBR(d):gap(d)===0?'Hoje':gap(d)===1?'Amanhã':dateBR(d);
const rowsOf=(a,fn)=>a.map(fn).join('');
const placeChip=(a,b='')=>`<span class="chip">${ico(a)}${esc(b)}</span>`;
const noResults=(icon,title,desc,action='')=>`<section class="none"><div class="well">${ico(icon)}</div><div><h3>${esc(title)}</h3><p>${esc(desc)}</p></div>${action}</section>`;
const cats=['Hidráulica','Elétrica','Instalação de equipamentos','Fixação e montagem','Vedação e acabamento','Automação','Preventiva','Outros'];
const building=`<svg class="mhDrawing" viewBox="0 0 530 255" aria-hidden="true">
<defs>
 <pattern id="bgrid" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="skewY(-15)"><path d="M0 24V0h24" stroke="#95a5b5" opacity=".14" fill="none"/></pattern>
 <linearGradient id="wall"><stop stop-color="#343b42"/><stop offset="1" stop-color="#171a20"/></linearGradient>
 <linearGradient id="amber" x2="0" y2="1"><stop stop-color="#ffbd5e"/><stop offset="1" stop-color="#df720a"/></linearGradient>
 <pattern id="slat" width="6" height="8" patternUnits="userSpaceOnUse"><path d="M1 0v8" stroke="#fbb061" stroke-width="2.3"/></pattern>
</defs>
<path fill="url(#bgrid)" d="M0 0h530v255H0z"/>
<g stroke="#8595a8" fill="none" stroke-width=".75" opacity=".42"><path d="M0 185 439 67M51 255 535 124M34 102l401 146M71 70l448 155M94 164l285 103M100 192V94m0 67 168 61 185-50M249 233V96M414 195V56M114 36l321 117M99 213 502 105" stroke-dasharray="4 4"/><path d="M30 163 290 92l210 78M26 174l229 83M389 21v164M92 88l319 116"/></g>
<g stroke-linejoin="round" stroke="#b8c6cf" stroke-width="1.2">
<path fill="#24292f" d="m67 169 213-57 188 68-212 58z"/><path d="m109 169 140 51 173-47v-62L250 69l-141 38z" fill="#252d36"/>
<path d="M110 105v64l138 51v-63z" fill="url(#wall)"/><path d="m248 220 174-47v-63l-174 47z" fill="#1e242a"/>
<path d="M263 209v-50l57-15v49z" fill="url(#amber)" stroke="#f8b761"/><path d="M281 153v51m20-56v50" stroke="#26292c" stroke-width="3"/>
<path d="M328 191v-50l81-22v50z" fill="#13181d"/><path d="m360 182 0-49m22-6v49m-33-40v50m-19-23 78-22" stroke="#63707b"/>
<path d="m127 170 67 25v-46l-67-24z" fill="#161b21"/><path d="m133 167 54 20v-35l-54-20z" fill="url(#slat)" stroke="none"/>
<path d="m206 200 27 10v-46l-27-10z" fill="#161b20"/><path d="M105 96 286 47l154 56-182 50z" fill="#485057"/><path d="M105 96v10l153 57v-10z" fill="#7e878d"/><path d="m258 163 182-50v-10l-182 50z" fill="#30373f"/>
<path d="m153 102 106 39 145-40V49L299 13 153 52z" fill="url(#wall)"/><path d="m259 141 145-40V49l-145 39z" fill="#181e24"/>
<path d="M269 131V91l83-23v41z" fill="#38444c"/><path d="M287 86v40m22-46v40m22-46v40" stroke="#aab8bd"/><path d="m363 106 30-8V56l-30 9z" fill="url(#slat)" stroke="none"/>
<path d="m144 46 153-41 117 42-154 42z" fill="#454c54"/><path d="M144 46v8l116 43v-8z" fill="#a5adb3"/><path d="m260 97 154-42v-8L260 89z" fill="#313942"/>
<path d="m167 99 52 19V81l-52-19z" fill="#1a1e23"/><path d="m172 97 41 15V84l-41-15z" fill="url(#slat)" stroke="none"/>
<path d="m81 173 51 19 16-4m-54-21-13 6m-10 4 52 19 12-3m122 33 71-19 12 4-71 20" fill="none"/>
</g>
<g stroke="#ffad43" fill="#201d18"><path d="m319 170 114-31h40M194 90l-69-25H68m277 22 71-20h43" fill="none"/><circle cx="319" cy="170" r="5"/><circle cx="194" cy="90" r="5"/><circle cx="345" cy="87" r="5"/></g>
<g fill="#ffb350"><circle cx="319" cy="170" r="2"/><circle cx="194" cy="90" r="2"/><circle cx="345" cy="87" r="2"/><path d="M63 63h6v4h-6zm395 2h6v4h-6zm14 72h6v4h-6z"/></g></svg>`;
const labels=['Imóveis','Pendências','Retornos','Garantias ativas'];
const statuses=['Concluído','Pendente','Retorno agendado'];
function photoSize(file){
  return (async()=>{
    if(!/^image\//.test(file.type)||file.size>26e6)throw Error('photo');
    const img=await createImageBitmap(file,{imageOrientation:'from-image'});
    try{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      for(const edge of [1600,1280,1000,780,600]){
        const scale=Math.min(1,edge/Math.max(img.width,img.height));
        canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const data=canvas.toDataURL('image/jpeg',.79);
        if(data.startsWith('data:image/jpeg;base64,')&&data.length<479000)return data;
      }
      throw Error('photo');
    }finally{img.close()}
  })();
}
export function mount(root,{api,inventory:items,name,dirty,exit,back}){
  // Classify suggestions only. Keep manual entries and all prior service records intact.
  const inventory=items.filter(x=>{
    const s=fold(x.name).trim();
    if(fold(x.g).trim()==='ferramentas')return /^(?:silver tape|fita |disco (?:de corte|diamantado)|lixa )/.test(s);
    return !/^(?:chave hidraulica|ferro de solda|passa-fio \d+ m|extensao eletrica|pulseira magnetica|balde vonder dobravel)\b/.test(s);
  });
  let db,mode=0,property='',query='',category='',active=true,form=null,saving=false,processing=false;
  const photos=new Map(),controller=new AbortController(),opt={signal:controller.signal};
  const $=id=>root.querySelector('#mh-'+id);
  const site=id=>db.properties.find(o=>o.id===id);
  const at=id=>db.visits.find(o=>o.id===id);
  const visits=id=>db.visits.filter(v=>v.propertyId===id).sort(byDate);
  const token=()=>crypto.randomUUID();
  const byStatus=[()=>true,v=>v.status==='Pendente',v=>!!due(v),covered];
  root.innerHTML=`<div class="hnav"><div class="bound"><div class="word"><img src="./marca.svg" alt="">FAZ<span>TUDO</span></div>
  <div class="hswitch">${btn('back','box','Caixa de ferramentas')}<span>${ico('house')}Manutenção por imóvel</span></div>
  <div class="user">${placeChip('person',name||'Equipe Ágora')}${iconBtn('exit','out','Sair da conta')}</div></div></div>
  <div class="bound mainH" id="mh-page"></div><dialog id="mh-editor"></dialog><dialog id="mh-viewer"></dialog>
  <div role="status" id="mh-toast" hidden></div>`;
  const page=$('page'),editor=$('editor'),viewer=$('viewer');
  let timer;
  function info(m){if(!active)return;const z=$('toast');clearTimeout(timer);z.hidden=false;z.textContent=m;timer=setTimeout(()=>z.hidden=true,4400)}
  async function load(){
    page.innerHTML='<div class="working" role="status">Consultando o histórico…</div>';
    try{db=await api();if(!active)return;if(property&&!site(property))property='';draw()}
    catch{if(active)page.innerHTML=noResults('refresh','Não foi possível abrir o histórico','Confira a conexão e tente novamente. Os registros continuam no Drive.',btn('refresh','refresh','Tentar novamente'))}
  }
  function draw(){
    const p=site(property),list=p?visits(property):db.visits,counts=[p?list.length:db.properties.length,...byStatus.slice(1).map(fn=>list.filter(fn).length)];
    const intro=p?`<div class="mhcrumb">${btn('all','back','Todos os imóveis')}<span> / </span> Ficha do imóvel</div>
     <section class="record"><div class="infoH"><div class="eyebrow">Imóvel</div><h1>${esc(p.name)}</h1>
     <div class="sub">${p.address?placeChip('pin',p.address):''}${p.contact||p.phone?placeChip('person',[p.contact,p.phone].filter(Boolean).join(' · ')):''}</div>
     ${p.notes?`<p class="pre">${esc(p.notes)}</p>`:''}</div><div class="bar">${btn('visit','plus','Nova visita',p.id,'accent')}${iconBtn('editp','edit','Editar imóvel',p.id)}${iconBtn('print','print','Imprimir histórico ou salvar em PDF')}</div></section>`:
     `<section class="banner">${building}<div class="infoH"><div class="eyebrow">Ágora Construtora • Faz Tudo</div>
     <h1>Histórico de <em>manutenção</em></h1><p>Consulte o que foi feito em cada imóvel e prepare a próxima visita.</p>
     <div class="bar">${btn('newp','plus','Cadastrar imóvel','','accent')}${db.properties.length?btn('visit','note','Registrar visita'):''}</div></div></section>`;
    const filter=`<div class="metrics" role="group" aria-label="Filtrar histórico">${rowsOf(labels,(l,i)=>`<button type="button" data-act="filter" data-id="${i}" aria-pressed="${i===mode}">${ico(['house','clock','calendar','shield'][i])}<span>${!i&&p?'Visitas':l}</span><b>${counts[i]}</b></button>`)}</div>`;
    page.innerHTML=intro+filter+`<div class="findH"><h2>${mode?['','Pendências','Agenda de retornos','Garantias ativas'][mode]:p?'Linha do tempo':'Meus imóveis'}</h2>
      <label class="queryH">${ico('search')}<input type="search" id="mh-search" aria-label="Pesquisar histórico" placeholder="${p?'Serviço, ambiente ou material':'Imóvel, endereço, serviço ou material'}" value="${esc(query)}"></label>
      ${p||mode?`<select id="mh-category" aria-label="Tipo de serviço"><option value="">Todos os serviços</option>${rowsOf(cats,c=>`<option${c===category?' selected':''}>${esc(c)}</option>`)}</select>`:''}
      ${iconBtn('refresh','refresh','Atualizar histórico')}</div><div id="mh-results"></div><div class="hfoot">${placeChip('shield','Acesso da equipe Ágora')}<span>${db.properties.length} ${db.properties.length===1?'imóvel':'imóveis'} · ${db.visits.length} visita${db.visits.length===1?'':'s'}</span></div>`;
    $('search').oninput=e=>{query=e.target.value;renderList()};
    if($('category'))$('category').onchange=e=>{category=e.target.value;renderList()};
    renderList();
  }


  const searchFor=p=>[p.name,p.address,p.contact,p.phone,p.notes].join(' ');
  const keywords=v=>[v.title,v.work,v.area,v.category,v.technician,v.notes,v.status,dateBR(v.date),...v.materials.map(m=>m.name)].join(' ');
  const matches=text=>{const normalized=fold(text);return fold(query).trim().split(/\s+/).every(q=>normalized.includes(q))};
  function renderList(){
    clearPaper();
    const result=$('results');
    if(!mode&&!property){
      let cards=db.properties.map(p=>{
        const vs=visits(p.id);
        return {p,vs,found:vs.find(v=>matches(searchFor(p)+' '+keywords(v)))};
      }).filter(({p,found})=>matches(searchFor(p))||found).sort((a,b)=>(b.vs[0]?.date||'').localeCompare(a.vs[0]?.date||'')||a.p.name.localeCompare(b.p.name,'pt-BR'));
      if(!db.properties.length){result.innerHTML=noResults('house','Cadastre o primeiro imóvel','Depois, registre o serviço, as peças usadas e as fotos de antes e depois.');return}
      if(cards.length){result.innerHTML=`<div class="pcards">${rowsOf(cards,({p,vs,found})=>{
        const last=found||vs[0],ret=vs.filter(due).sort((a,b)=>a.followUp.localeCompare(b.followUp))[0],pend=vs.filter(v=>v.status==='Pendente').length,warr=vs.filter(covered).length;
        return `<button class="prop" data-act="property" data-id="${p.id}"><div class="pname"><div class="well">${ico('house')}</div><div><h3>${esc(p.name)}</h3><p>${esc(p.address||p.contact||'Endereço não informado')}</p></div>${ico('arrow')}</div><div class="recent">${last?`<small>${query&&last!==vs[0]?'Visita encontrada':'Última visita'} · ${dateBR(last.date)}</small><strong>${esc(last.title)}</strong>`:'<small>Nenhuma visita registrada</small>'}</div>
         <div class="chips">${mark(vs.length+' visita'+(vs.length===1?'':'s'))}${pend?mark(pend+' pendente'+(pend===1?'':'s'),'gold'):''}${ret?mark('Retorno · '+dateNote(ret.followUp),gap(ret.followUp)<0?'red':'blue'):''}${warr?mark(warr+' em garantia','green'):''}</div></button>`
      })}</div>`;return}
    }else{
      const filtered=db.visits.filter(v=>(!property||v.propertyId===property)&&byStatus[mode](v)&&(!category||v.category===category)&&matches(keywords(v)+' '+searchFor(site(v.propertyId))));
      filtered.sort((a,b)=>mode===2?a.followUp.localeCompare(b.followUp)||byDate(a,b):mode===3?a.warranty.localeCompare(b.warranty)||byDate(a,b):byDate(a,b));
      if(filtered.length){result.innerHTML=`<div class="timeline">${rowsOf(filtered,v=>card(v))}</div>`;showImages(result);return}
      if(!query&&!category){
        result.innerHTML=noResults(['note','check','calendar','shield'][mode],['Registre a primeira visita','Nenhuma pendência','Nenhum retorno agendado','Nenhuma garantia ativa'][mode],['Guarde o diagnóstico, o serviço executado e os materiais usados.','Os serviços marcados como pendentes aparecerão aqui.','Ao registrar uma visita, informe a data prevista para voltar.','Informe o fim da garantia na visita para acompanhar os prazos.'][mode]);return
      }
    }
    result.innerHTML=noResults('search','Nenhum resultado','Tente outro termo ou limpe os filtros.',btn('clear','','Limpar filtros'));
  }
  function card(v){
    const p=site(v.propertyId);
    const ws=gap(v.warranty),sameRoom=v.area?visits(v.propertyId).filter(z=>z.id!==v.id&&fold(z.area)===fold(v.area)&&z.category===v.category&&z.date<v.date&&z.warranty&&z.warranty>=v.date)[0]:null;
    return `<article class="visit" id="v-${v.id}"><div class="vdate"><b>${dateBR(v.date).slice(0,5)}</b><span>${v.date.slice(0,4)}</span></div>
    <div class="vbody"><div class="vtop"><div>${!property?btn('property','house',p.name,p.id,'textbtn'):''}
      <div class="meta">${esc([v.category,v.area].filter(Boolean).join(' · '))}</div><h3>${esc(v.title)}</h3></div>
      <div class="bar">${mark(v.status,v.status==='Pendente'?'gold':v.status==='Concluído'?'green':'blue')}${iconBtn('print','print','Imprimir visita com fotos',v.id)}${iconBtn('editv','edit','Editar visita',v.id)}</div></div>
     ${v.technician?placeChip('person',v.technician):''}
     ${v.work?`<p class="pre">${esc(v.work)}</p>`:''}
     ${v.materials.length?`<div class="materials"><h4>Materiais usados</h4>${rowsOf(v.materials,m=>`<div><span>${esc(m.name)}</span><b>${m.qty.toLocaleString('pt-BR',{maximumFractionDigits:4})} ${esc(m.unit)}</b></div>`)}</div>`:''}
     ${v.photos.length?`<div class="pictures">${rowsOf(v.photos,f=>`<button type="button" data-photo="${esc(f.id)}" data-act="zoom" data-id="${esc(f.id)}"><span>${esc(f.stage)}</span></button>`)}</div>`:''}
     ${v.notes?`<p class="pre memo">${esc(v.notes)}</p>`:''}
     ${sameRoom?`<p class="flag">${ico('shield')} Confira a possível cobertura do serviço “${esc(sameRoom.title)}”, realizado em ${dateBR(sameRoom.date)} neste ambiente.</p>`:''}
     <div class="chips">${v.warranty?mark((ws<0?'Garantia encerrada em ':ws===0?'Garantia vence hoje · ':ws<31?'Garantia vence em '+ws+' dias · ':'Garantia até ')+dateBR(v.warranty),ws<0?'':ws<31?'gold':'green'):''}
     ${due(v)?mark('Retorno · '+dateNote(v.followUp),gap(v.followUp)<0?'red':'blue'):''}</div>
     <div class="bar line">${due(v)?btn('ics','calendar','Salvar na agenda',v.id,'textbtn'):''}${v.status!=='Concluído'?btn('resolve','check','Concluir serviço',v.id,'textbtn'):''}${btn('copy','note','Copiar resumo',v.id,'textbtn')}${btn('repeat','plus','Nova visita aqui',v.id,'textbtn')}</div>
    </div></article>`;
  }
  async function picture(id){
    if(!photos.has(id))photos.set(id,api(null,id).then(r=>r.data).catch(e=>{photos.delete(id);throw e}));
    return photos.get(id);
  }
  async function showImages(el){
    const pending=[...el.querySelectorAll('[data-photo]')];
    const run=async()=>{
      while(pending.length&&active){
        const b=pending.shift();if(!b.isConnected)continue;
        try{const uri=await picture(b.dataset.photo);if(!active||!b.isConnected)continue;
          const im=new Image();im.src=uri;im.alt=b.textContent||'Foto da visita';b.prepend(im);
        }catch{if(b.isConnected)b.append(' Tentar abrir')}
      }
    };
    await Promise.all([run(),run(),run()]);
  }
  async function zoom(id){
    viewer.innerHTML='<p>Carregando foto…</p>';viewer.showModal();
    try{
      const src=id.startsWith('draft-')?form.photos[Number(id.slice(6))].data:await picture(id);
      if(!active||!viewer.open)return;
      viewer.innerHTML=iconBtn('closepic','close','Fechar foto');
      const img=new Image();img.src=src;img.alt='Foto da visita';viewer.append(img);
    }catch{if(active)viewer.innerHTML=iconBtn('closepic','close','Fechar foto')+'<p>Não foi possível abrir a foto.</p>'}
  }
  const optList=(opts,val)=>rowsOf(opts,x=>`<option value="${esc(x)}"${x===val?' selected':''}>${esc(x)}</option>`);
  const ctl=(key,label,val='',len=120,cls='',extra='',ph='')=>`<label class="field ${cls}"><span>${esc(label)}</span><input name="${key}" value="${esc(val)}" maxlength="${len}" placeholder="${esc(ph)}" ${extra}></label>`;
  const memo=(key,label,val,max,ph)=>`<label class="field wide"><span>${esc(label)}</span><textarea name="${key}" maxlength="${max}" rows="3" placeholder="${esc(ph)}">${esc(val)}</textarea></label>`;
  const sel=(key,label,choices,val,cls='')=>`<label class="field ${cls}"><span>${esc(label)}</span><select name="${key}">${optList(choices,val)}</select></label>`;
  function openForm(kind,rec={},defaults={}){
    const creating=!rec.id,isP=kind==='property',pId=rec.propertyId||defaults.propertyId||property;
    form={kind,id:rec.id||token(),revision:db.revision,modified:false,photos:structuredClone(rec.photos||[]),prev:rec.id?rec:null};
    const title=isP?creating?'Cadastrar imóvel':'Editar imóvel':defaults.close?'Concluir serviço':creating?'Registrar visita':'Editar visita';
    const propFields=ctl('name','Nome do imóvel *',rec.name,180,'wide','required','Ex. Residencial Ipê · Casa 12')+
    ctl('address','Endereço e complemento',rec.address,300,'wide','autocomplete="off"','Rua, número, unidade e cidade')+
    ctl('contact','Contato',rec.contact)+ctl('phone','Telefone',rec.phone,40,'','type="tel"')+
    memo('notes','Observações para a próxima visita',rec.notes,2000,'Acesso, localização do registro geral ou cuidados com o imóvel');
    const when='type="date" min="1900-01-01" max="2199-12-31"';
    const vs=isP?'':`<label class="field wide"><span>Imóvel *</span><select name="propertyId" required ${creating?'':'disabled'}><option value="">Selecione o imóvel</option>${rowsOf(db.properties.slice().sort((a,b)=>a.name.localeCompare(b.name)),p=>`<option value="${p.id}"${p.id===pId?' selected':''}>${esc(p.name+(p.address?' · '+p.address:''))}</option>`)}</select></label>
    ${ctl('date','Data da visita *',rec.date||today(),10,'',when+' required')}
    ${ctl('technician','Responsável',rec.technician??name)}
    ${sel('category','Tipo de serviço',cats,rec.category||defaults.category||cats[0])}
    ${ctl('area','Ambiente',rec.area||defaults.area,120,'','','Ex. Banheiro social')}
    <div class="wide" id="mh-clue" hidden></div>
    ${ctl('title','Serviço *',rec.title,180,'wide','required','Ex. Troca do sifão da bancada')}
    ${memo('work','Diagnóstico e serviço realizado',rec.work,5000,'O que encontrou, o que fez e como verificou o resultado')}
    <section class="wide hblock"><div class="split"><h3>Materiais usados</h3>${btn('addm','plus','Adicionar')}</div>
    <div id="mh-parts"></div><datalist id="mh-options">${rowsOf(inventory,x=>`<option value="${esc(x.name)}"></option>`)}</datalist>
    <small>Escolha um consumível da caixa ou digite outro material. O saldo da caixa continua igual.</small></section>
    <section class="wide hblock"><h3>Fotos da visita</h3><div id="mh-pics"></div>
     <div class="uploads">${rowsOf(['Antes','Depois','Registro'],s=>`<label class="mb">${ico('camera')} ${s}<input type="file" accept="image/*" multiple data-stage="${s}"></label>`)}</div><small id="mh-photo-note">Até 6 fotos por visita. Toque na foto para ampliar.</small>
    </section>
    ${sel('status','Situação',statuses,defaults.close?'Concluído':rec.status||'Concluído','wide')}
    ${ctl('followUp','Retorno previsto',rec.followUp,10,'',when)}
    ${ctl('warranty','Garantia até',rec.warranty,10,'',when)}
    <div class="wide quick">${[30,90,180,365].map(n=>btn('warranty','',n+' dias',n,'mini')).join('')}${btn('warranty','','Limpar',0,'mini')}</div>
    ${memo('notes','Observações e próximos passos',rec.notes,3000,'Pendências, referência da nota ou condições da garantia')}`;
    editor.innerHTML=`<form id="mh-form" autocomplete="off"><div class="formhead"><h2 id="mh-title">${title}</h2>${iconBtn('cancel','close','Fechar')}</div>
    <div class="fields">${isP?propFields:vs}</div>
    <div class="formfoot"><div id="mh-error" role="alert" hidden></div><div class="split">${btn('cancel','','Cancelar','','textbtn')}<button class="mb accent" type="submit">${ico('check')}Salvar ${isP?'imóvel':'visita'}</button></div></div></form>`;
    editor.setAttribute('aria-labelledby','mh-title');editor.showModal();editor.scrollTop=0;
    const f=$('form');
    f.oninput=changed;
    f.onsubmit=save;
    if(!isP){
      (rec.materials||[]).forEach(addPart);paintPics();
      const fields=f.elements;
      const help=()=>{
        const p=fields.propertyId.value,area=fold(fields.area.value.trim()),cat=fields.category.value;
        const prev=visits(p).find(v=>v.id!==rec.id&&covered(v)&&cat===v.category&&area&&fold(v.area)===area);
        const clue=$('clue');clue.hidden=!prev;
        if(prev)clue.textContent='Confira a garantia de “'+prev.title+'” neste ambiente. Prazo até '+dateBR(prev.warranty)+'.';
      };
      for(const k of ['area','category','propertyId'])fields[k].addEventListener('input',help);
      help();
      const dates=()=>{fields.followUp.min=fields.warranty.min=fields.date.value||'1900-01-01';fields.followUp.required=fields.status.value==='Retorno agendado'};
      fields.date.onchange=fields.status.onchange=dates;dates();
      fields.followUp.onchange=()=>{if(fields.followUp.value&&fields.status.value==='Concluído')fields.status.value='Retorno agendado';dates()};
      if(defaults.close){fields.followUp.value='';changed()}
      for(const picker of editor.querySelectorAll('input[type=file]'))picker.onchange=()=>readPhotos(picker);
    }
  }


  function changed(){form.modified=true;dirty(true)}
  function addPart(m={}){
    const row=document.createElement('div');row.className='part';
    row.innerHTML=`<input class="mName" list="mh-options" aria-label="Material" maxlength="150" required placeholder="Peça, marca ou modelo" value="${esc(m.name)}">
      <input class="qty" type="number" aria-label="Quantidade" min="0.0001" max="999999" step="any" required value="${esc(m.qty??1)}">
      <input class="unit" aria-label="Unidade" maxlength="30" value="${esc(m.unit||'un')}" required>${iconBtn('delm','close','Remover material')}`;
    row.querySelector('.mName').oninput=e=>{const entry=inventory.find(o=>o.name===e.target.value);if(entry)row.querySelector('.unit').value=entry.unit};
    $('parts').append(row);return row;
  }
  function paintPics(){
    $('pics').innerHTML=rowsOf(form.photos,(p,i)=>`<div class="photopart"><button type="button" data-act="zoom" data-id="${p.id||'draft-'+i}" ${p.id?'data-photo="'+esc(p.id)+'"':''}>${p.data?'<img alt="'+esc(p.stage)+'" src="'+esc(p.data)+'">':''}<span>${esc(p.stage)}</span></button>${iconBtn('delphoto','close','Retirar foto da visita',i)}</div>`);
    showImages($('pics'));
  }
  const report=m=>{if(!active||!form)return;const el=$('error');el.hidden=!m;el.textContent=m};
  async function readPhotos(input){
    if(processing||saving)return;
    const files=[...input.files],stage=input.dataset.stage;input.value='';
    if(files.length+form.photos.length>6)return report('Selecione até seis fotos no total.');
    processing=true;report('');const note=$('photo-note'),old=note.textContent;note.textContent='Preparando imagens…';
    try{
      for(const file of files){const data=await photoSize(file);if(!active)return;form.photos.push({data,stage});changed();paintPics()}
    }catch{report('Uma das fotos não abriu. Use JPEG, PNG ou WebP de até 25 MB.')}
    finally{processing=false;note.textContent=old}
  }
  function closeForm(force=false){
    if(!force&&(saving||processing||form?.modified&&!confirm('Descartar as alterações desta ficha?')))return;
    dirty(false);form=null;editor.close();editor.replaceChildren();
  }
  async function save(e){
    e.preventDefault();
    if(saving||processing)return report('Aguarde a conclusão das imagens e do salvamento.');
    const f=e.currentTarget,fields=f.elements,kind=form.kind;
    const r={id:form.id};
    const names=kind==='property'?['name','address','contact','phone','notes']:['propertyId','date','area','category','title','work','technician','status','warranty','followUp','notes'];
    for(const k of names)r[k]=fields.namedItem(k).value.trim();
    if(kind==='visit'){
      if(!r.title)return report('Informe o serviço realizado.');
      if(r.status==='Concluído'&&r.followUp){if(!confirm('Concluir e retirar este atendimento da agenda de retornos?'))return;r.followUp=''}
      r.materials=Array.from(f.querySelectorAll('.part'),row=>({name:row.querySelector('.mName').value.trim(),qty:Number(row.querySelector('.qty').value),unit:row.querySelector('.unit').value.trim()}));
      if(r.materials.some(m=>!m.name||!m.unit))return report('Informe a peça e sua unidade.');
      r.photos=form.photos;
    }else{
      if(!r.name)return report('Informe o nome do imóvel.');
      if(db.properties.some(p=>p.id!==r.id&&fold(p.name)===fold(r.name)&&fold(p.address)===fold(r.address)))return report('Esse imóvel já existe com o mesmo nome e endereço.');
    }
    saving=true;dirty(true);report('');
    const b=f.querySelector('button[type=submit]'),label=b.innerHTML;b.disabled=true;b.textContent='Salvando…';
    f.querySelector('.fields').inert=true;
    try{
      db=await api({revision:form.revision,kind,record:r});
      if(!active)return;
      closeForm(true);
      changeView(kind==='property'?r.id:r.propertyId);
      info(kind==='property'?'Imóvel salvo no Drive.':'Visita salva no Drive.');
    }catch(err){
      if(!active)return;
      if(err.message==='conflict'){
        try{
          const latest=await api();
          const match=(kind==='property'?latest.properties:latest.visits).find(o=>o.id===r.id);
          if(!active)return;
          if(!match&&!form.prev||match&&match.updatedAt===form.prev?.updatedAt){
            db=latest;form.revision=db.revision;
            report('Outra ficha mudou. Seus dados estão aqui. Confira e salve novamente.');
          }else{
            report('Esta ficha mudou em outra sessão. Confira as duas versões antes de salvar. Você pode copiar seu texto antes de fechar e atualizar.');
            const dl=btn('draft','note','Baixar rascunho');$('error').insertAdjacentHTML('beforeend',dl);
          }
        }catch{report('A base mudou. Confira a conexão antes de tentar de novo.')}
      }else report(err.message==='invalid'?'Confira as datas, quantidades e campos obrigatórios.':err.message==='too-large'?'O registro ultrapassou o limite de armazenamento. Guarde um rascunho.':'Não foi possível confirmar o salvamento. Confira a conexão e tente novamente.');
      if(active&&form&&!$('error').querySelector('button'))$('error').insertAdjacentHTML('beforeend',btn('draft','note','Baixar rascunho'));
      if(active&&form)form.draft=r;
    }finally{saving=false;if(f.isConnected){f.querySelector('.fields').inert=false;b.disabled=false;b.innerHTML=label}}
  }
  function changeView(id='',view=0){
    mode=view;property=id;query='';category='';draw();window.scrollTo(0,0);
  }
  function download(text,mime,file){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  function ics(v){
    const clean=s=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([;,])/g,'\\$1');
    const title='Retorno · '+site(v.propertyId).name+' · '+v.title;
    download(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Agora//Faz Tudo//PT','BEGIN:VEVENT','UID:'+v.id+'@agoracons.com.br','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART;VALUE=DATE:'+v.followUp.replaceAll('-',''),'SUMMARY:'+clean(title),'LOCATION:'+clean(site(v.propertyId).address),'END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar;charset=utf-8','Retorno-'+v.followUp+'.ics');
  }
  async function copy(v){
    const summary=[site(v.propertyId).name+' · '+dateBR(v.date),v.title+[v.area].filter(Boolean).map(a=>' · '+a).join(''),v.work,v.materials.length?'Materiais usados':'',...v.materials.map(m=>m.qty+' '+m.unit+' — '+m.name),v.status,due(v)?'Retorno em '+dateBR(v.followUp):'',v.warranty?'Garantia até '+dateBR(v.warranty):''].filter(Boolean).join('\n');
    try{await navigator.clipboard.writeText(summary);info('Resumo copiado.')}
    catch{if(active){viewer.innerHTML=iconBtn('closepic','close','Fechar')+'<textarea readonly aria-label="Resumo da visita"></textarea>';const ta=viewer.querySelector('textarea');ta.value=summary;viewer.showModal();ta.select()}}
  }
  // The active filter defines the batch. The printer on a visit always prints only that visit.
  let paper=null,preparing=false;
  const selection=id=>Array.from(page.querySelectorAll('.visit'),node=>at(node.id.slice(2)))
    .filter(v=>v&&(!id||v.id===id)).map(v=>({v,p:site(v.propertyId)}));
  function clearPaper(){paper?.remove();paper=null}
  window.addEventListener('beforeprint',()=>{
    if(!active||paper||!db||root.hidden||editor.open||viewer.open)return;
    const records=selection();
    if(!records.length)return;
    const onScreen=new Map();
    for(const b of page.querySelectorAll('.visit [data-photo]')){
      const img=b.querySelector('img');if(img?.naturalWidth)onScreen.set(b.dataset.photo,img.src);
    }
    paper=visitSheets(records,onScreen);
  },opt);
  window.addEventListener('afterprint',clearPaper,opt);
  async function printList(id){
    if(preparing)return;
    clearPaper();
    const records=selection(id);
    if(!records.length)return info('Selecione uma visita para imprimir.');
    const queue=[...new Set(records.flatMap(({v})=>v.photos.map(p=>p.id)))],images=new Map();
    const buttons=[...root.querySelectorAll('[data-act="print"]')];
    preparing=true;buttons.forEach(b=>b.disabled=true);
    const run=async()=>{
      while(queue.length&&active){
        const key=queue.shift();
        try{
          const src=await picture(key);
          const img=new Image();img.src=src;await img.decode();images.set(key,src);
        }catch{ /* Preserve the record and identify any unavailable photo on paper. */ }
      }
    };
    try{
      await Promise.all([document.fonts.ready,run(),run(),run()]);
      if(!active||root.hidden||!buttons.some(b=>b.isConnected))return;
      clearPaper();paper=visitSheets(records,images);
      const sheet=paper;
      await Promise.allSettled([...sheet.querySelectorAll('img')].map(img=>img.decode()));
      if(active&&sheet.isConnected&&!root.hidden&&buttons.some(b=>b.isConnected)){
        window.print();
        // On some mobile browsers print() returns before the print preview opens.
        if(sheet.isConnected)setTimeout(()=>{if(paper===sheet)clearPaper()},60000);
      }else clearPaper();
    }catch{clearPaper();info('Não foi possível preparar a impressão. Tente novamente.')}
    finally{preparing=false;buttons.forEach(b=>b.disabled=false)}
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest('button[data-act]');
    if(!button||!active)return;
    const {act,id}=button.dataset;
    if(saving||processing)return;
    switch(act){
      case 'exit':exit();break;
      case 'back':back();break;
      case 'newp':openForm('property');break;
      case 'editp':openForm('property',site(id));break;
      case 'property':changeView(id);break;
      case 'all':changeView();break;
      case 'filter':changeView(property,Number(id));break;
      case 'clear':changeView(property,mode);break;
      case 'refresh':load();break;
      case 'visit':openForm('visit');break;
      case 'editv':openForm('visit',at(id));break;
      case 'resolve':openForm('visit',at(id),{close:true});break;
      case 'repeat':openForm('visit',{},at(id));break;
      case 'zoom':zoom(id);break;
      case 'closepic':viewer.close();break;
      case 'addm':addPart().querySelector('input').focus();changed();break;
      case 'delm':button.closest('.part').remove();changed();break;
      case 'delphoto':form.photos.splice(Number(id),1);paintPics();changed();break;
      case 'cancel':closeForm();break;
      case 'warranty':{
        const f=$('form').elements;if(!f.date.value)break;
        f.warranty.value=Number(id)?new Date(Date.parse(f.date.value)+Number(id)*86400000).toISOString().slice(0,10):'';changed();break
      }
      case 'ics':ics(at(id));break;
      case 'copy':copy(at(id));break;
      case 'draft':if(form.draft)download(JSON.stringify(form.draft,null,2),'application/json','Rascunho-Faz-Tudo.json');break;
      case 'print':printList(id);break;
    }
  },opt);
  editor.addEventListener('cancel',e=>{e.preventDefault();closeForm()},opt);
  viewer.onclose=()=>viewer.replaceChildren();
  load();
  return {destroy(){
    active=false;clearPaper();controller.abort();clearTimeout(timer);photos.clear();
    if(viewer.open)viewer.close();if(editor.open)editor.close();root.replaceChildren();db=null;form=null;
  }};
}


// Mesmo formato A4, marca e margens da listagem de conferência do Faz Tudo.
function visitSheets(selected,images){
  const paper=document.createElement('div');
  paper.id='mh-paper';paper.className='measuring';paper.setAttribute('aria-hidden','true');
  document.body.append(paper);
  const issued=dateBR(today()), pages=[];
  const section=title=>`<div class="rp-label">${esc(title)}</div>`;
  const pair=(k,v)=>v?`<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`:'';
  const rows=(data,fn)=>data.map(fn).join('');
  try{
    for(const [index,{v,p}] of selected.entries()){
      let cells,footer,part=0;
      const tag=selected.length===1?'Visita técnica':`Visita ${index+1} de ${selected.length}`;
      function page(){
        const more=part++>0;
        const sheet=document.createElement('section');sheet.className='rp-sheet';
        sheet.innerHTML=`<div class="rp-head"><div class="rp-mark"><img src="./marca.svg" alt="">FAZ <b>TUDO</b></div>
          <div class="rp-dept">ÁGORA CONSTRUTORA</div><div class="rp-issue">Emissão<br>${issued}</div></div>
          <div class="rp-intro"><div>Relatório de visita</div><b>${dateBR(v.date)}</b></div>
          <div class="rp-body"></div>
          <div class="rp-foot"><span>Responsável &nbsp;<i></i></span><span>${tag} · ${dateBR(v.date)}</span><strong></strong></div>`;
        paper.append(sheet);pages.push(sheet);
        cells=sheet.querySelector('.rp-body');footer=sheet.querySelector('.rp-foot');
        cells.innerHTML=more?
          `<div class="rp-context"><b>${esc(p.name)}</b> · ${esc(v.title)} <em> / continuação</em></div>`:
          `<div class="rp-home"><strong>${esc(p.name)}</strong>${p.address?' <span>'+esc(p.address)+'</span>':''}</div>
          <div class="rp-facts">${pair('Tipo de serviço',v.category)}${pair('Ambiente',v.area)}${pair('Responsável',v.technician)}</div>
          <div class="rp-job">${esc(v.title)}</div>
          <div class="rp-dates">${pair('Situação',v.status)}${pair('Retorno previsto',due(v)?dateBR(v.followUp):'')}${v.warranty?pair('Garantia até',dateBR(v.warranty)):''}</div>`;
      }
      const fits=()=>cells.getBoundingClientRect().bottom+10<=footer.getBoundingClientRect().top;
      function add(html){
        const el=document.createElement('div');el.className='rp-block';el.innerHTML=html;cells.append(el);return el;
      }
      function block(html,next=html){
        const el=add(html);if(fits())return;
        el.remove();page();add(next);
      }
      // Split only long free text, keeping the heading and first lines together.
      function prose(title,value){
        let rest=(value||'').trim(),continued=false;
        while(rest){
          const el=add(section(title+(continued?' · continuação':''))+'<div class="rp-text"></div>');
          const t=el.lastElementChild;t.textContent=rest;
          if(fits())return;
          let lo=0,hi=rest.length;
          while(lo<hi){
            const mid=Math.ceil((lo+hi)/2);t.textContent=rest.slice(0,mid);
            if(fits())lo=mid;else hi=mid-1;
          }
          if(lo<Math.min(96,rest.length)&&el.previousElementSibling?.className!=='rp-context'){
            el.remove();page();continue;
          }
          if(!lo)throw Error('layout');
          const split=Math.max(rest.lastIndexOf(' ',lo),rest.lastIndexOf('\n',lo));
          if(split>lo*.75)lo=split;
          if(/[\uD800-\uDBFF]/.test(rest[lo-1]))lo--;
          t.textContent=rest.slice(0,lo).trimEnd();
          rest=rest.slice(lo).trimStart();continued=true;page();
        }
      }
      page();
      prose('Diagnóstico e serviço realizado',v.work);
      v.materials.forEach((m,i)=>{
        const row=`<div class="rp-item"><span>${esc(m.name)}</span><b>${m.qty.toLocaleString('pt-BR',{maximumFractionDigits:4})} ${esc(m.unit)}</b></div>`;
        block((i?'':section('Materiais usados'))+row,section('Materiais usados'+(i?' · continuação':''))+row);
      });
      prose('Observações e próximos passos',v.notes);
      const order=['Antes','Depois','Registro'];
      const pics=[...v.photos].sort((a,b)=>order.indexOf(a.stage)-order.indexOf(b.stage));
      // Prefer one row for three photos. Fit the actual free space before opening a new sheet.
      const photoRow=list=>`<div class="rp-pics">${rows(list,photo=>{
        const uri=images.get(photo.id);
        return `<figure>${uri?'<img alt="" src="'+esc(uri)+'">':'<div class="rp-missing">Foto indisponível</div>'}<figcaption>${esc(photo.stage)}</figcaption></figure>`;
      })}</div>`;
      function placePhotos(lines,title,preferred){
        const el=add((title?section(title):'')+lines.map(photoRow).join(''));
        const height=mm=>el.style.setProperty('--rp-height',mm+'mm');
        height(preferred);
        if(fits())return true;
        const excess=cells.getBoundingClientRect().bottom+12-footer.getBoundingClientRect().top;
        height(Math.max(32,Math.floor(preferred-excess*25.4/96/lines.length)));
        if(fits())return true;
        el.remove();return false;
      }
      if(pics.length){
        const title='Fotos da visita',count=pics.length,cols=count===4?2:3;
        const lines=count<=cols?[pics]:[pics.slice(0,cols),pics.slice(cols)];
        const preferred=count<3?48:count===3?45:42;
        if(placePhotos(lines,title,preferred))continue;
        if(count===4&&placePhotos([pics],title,35))continue;
        if(lines.length===2&&placePhotos([lines[0]],title,42)){
          page();placePhotos([lines[1]],title+' · continuação',45);
        }else{
          page();placePhotos(lines,title,preferred);
        }
      }
    }
    pages.forEach((el,i)=>el.querySelector('.rp-foot strong').textContent=`Página ${i+1} de ${pages.length}`);
    paper.classList.remove('measuring');
    return paper;
  }catch(error){paper.remove();throw error}
}
