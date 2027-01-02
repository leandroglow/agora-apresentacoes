import {isDeepStrictEqual as same} from 'node:util';
import {DriveInventoryStore} from '../inventory-store.mjs';

const FILE='1ME1TPOZEa8s48OWBgK5zs-L_FPJbRPFR';
const ORIGIN='https://apresentacoes.agoracons.com.br';
const groups=['Ferramentas','Parafusos e fixadores','Acessórios e limpeza','Hidráulica','Água fria · 25 mm','Aquatherm · 22 mm','Elétrica','Automação','Proteção'];
const levels=['A verificar','Recarregar','Carregando','Pronta','Trocar pilhas','Revisar'];
const plain=a=>a && typeof a==='object' && !Array.isArray(a);
const exact=(a,fields)=>plain(a)&&Object.keys(a).length===fields.length&&fields.every(f=>Object.hasOwn(a,f));
const label=(v,length)=>typeof v==='string'&&v.trim().length>0&&v.length<=length;
const qty=v=>v===null||(Number.isFinite(v)&&v>=0&&v<=999999);
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&!(id in Object.prototype)&&id!=='prototype';
function validRow(row,id){
  if(!exact(row,['item','ok','bat']))return false;
  const {item:i,ok,bat}=row;
  if(i===null)return ok===null&&bat===null;
  return exact(i,['id','g','name','unit','bat','have','goal','note'])&&i.id===id&&groups.includes(i.g)
    &&label(i.name,240)&&label(i.unit,30)&&typeof i.bat==='boolean'&&qty(i.have)&&qty(i.goal)
    &&typeof i.note==='string'&&i.note.length<=1200
    &&(bat===null||(i.bat&&levels.includes(bat)))
    &&(ok===null||(exact(ok,['name','have','goal'])&&ok.name===i.name&&ok.have===i.have&&ok.goal===i.goal&&i.goal!==null&&i.have!==null));
}
export function currentWeek(now=new Date()){
  const t=new Date(now.toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})+'T12:00:00Z');
  t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7);return t.toISOString().slice(0,10);
}
function checkEnvelope(x){
  if(!x||x.format!=='faz-tudo-v1'||!Number.isSafeInteger(x.revision)||x.revision<1||!Array.isArray(x.state?.items)
     ||!plain(x.state.weeks)||!Number.isSafeInteger(x.state.time))throw Error('invalid-store');
  const ids=new Set();
  for(const i of x.state.items){
    if(!validId(i?.id)||ids.has(i.id)||!validRow({item:i,ok:null,bat:null},i.id))throw Error('invalid-item');
    ids.add(i.id);
  }
  for(const [k,w] of Object.entries(x.state.weeks)){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||!plain(w.ok)||!plain(w.bat))throw Error('invalid-history');
  }
  return x;
}
function record(state,w,id){
  return {item:state.items.find(i=>i.id===id)??null,ok:w?.ok[id]??null,bat:w?.bat[id]??null};
}
function apply(state,patch,week){
  const w=state.weeks[week]??={ok:{},bat:{}};
  let changed=false;
  for(const {id,from,to} of patch){
    const actual=record(state,w,id);
    if(same(actual,to))continue;
    if(!same(actual,from))return 'conflict';
    const idx=state.items.findIndex(x=>x.id===id);
    if(to.item===null)state.items.splice(idx,1);
    else if(idx<0)state.items.push(to.item);
    else state.items[idx]=to.item;
    for(const field of ['ok','bat']){
      if(to[field]===null)delete w[field][id];else w[field][id]=to[field];
    }
    changed=true;
  }
  return changed?'write':'done';
}
// Allowlist only. Never forward the Drive document, notes, item IDs or weekly records.
function publicCatalog({state}){
  return {items:state.items.map(({id,g,name,unit,goal,bat})=>{
    const key=state.photoKeys?.[id];
    const photo=typeof key==='string'&&/^[a-f0-9]{24}$/.test(key)?key:null;
    return {g,name,unit,quantity:goal,bat,photo};
  })};
}
export function createHandler({store,historyStore,photoStore,authorize,clock=()=>new Date()}={}){
  let pending;
  async function catalog(){
    // Concurrent visitors share only a sanitized result, never a private response.
    if(!pending){
      const db=store||new DriveInventoryStore({fileId:FILE});
      pending=db.get().then(({envelope})=>publicCatalog(checkEnvelope(envelope)))
        .finally(()=>{pending=undefined});
    }
    return pending;
  }
  return async function fazTudo(req,res){
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Vary','Origin');
    if(req.headers.origin!==ORIGIN)return res.status(403).json({code:'origin'});
    res.setHeader('Access-Control-Allow-Origin',ORIGIN);
    res.setHeader('Access-Control-Allow-Methods','GET, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
    if(req.method==='OPTIONS')return res.status(204).end();
    if(!['PUT','GET'].includes(req.method))return res.status(405).json({code:'method'});
    const query=new URL(req.url||'/','https://agora.local').searchParams;
    if(query.get('view')==='manutencao' && query.getAll('view').length===1){
      const auth=authorize||(await import('../auth.mjs')).requireInventoryAuth;
      if(!await auth(req,res))return;
      const {history}=await import('./faz-tudo-historico.mjs');
      return history(req,res,{historyStore,photoStore,clock,query});
    }
    if(query.has('view')){
      if(query.get('view')!=='catalogo'||query.getAll('view').length!==1)return res.status(400).json({code:'view'});
      if(req.method!=='GET')return res.status(405).json({code:'method'});
      try{return res.status(200).json(await catalog())}
      catch{return res.status(503).json({code:'catalog-unavailable'})}
    }
    const auth=authorize||(await import('../auth.mjs')).requireInventoryAuth;
    if(!await auth(req,res))return;
    try{
      const db=store||new DriveInventoryStore({fileId:FILE});
      const week=currentWeek(clock());
      const send=x=>res.status(200).json({week,revision:x.revision,state:x.state});
      if(req.method==='GET')return send(checkEnvelope((await db.get()).envelope));
      const fail=()=>res.status(400).json({code:'invalid'});
      let body=req.body;
      if(!/^application\/json\b/i.test(req.headers['content-type']||''))return fail();
      if(typeof body==='string'){try{body=JSON.parse(body)}catch{return fail()}}
      if(!plain(body)||Buffer.byteLength(JSON.stringify(body))>500000)return fail();
      if(body.week!==week)return res.status(409).json({code:'week-changed'});
      const patch=body.changes;
      if(!Array.isArray(patch)||!patch.length||patch.length>300||patch.some(x=>!plain(x)||!validId(x.id)
        ||!validRow(x.from,x.id)||!validRow(x.to,x.id))||new Set(patch.map(x=>x.id)).size!==patch.length)return fail();
      for(let attempt=0;attempt<3;attempt++){
        const {envelope,etag}=await db.get();
        const next=structuredClone(checkEnvelope(envelope));
        const op=apply(next.state,patch,week);
        if(op==='conflict')return res.status(409).json({code:'conflict'});
        if(op==='done')return send(envelope);
        if(next.state.items.length>2000)return fail();
        next.revision++;next.state.time=Math.max(clock().valueOf(),next.state.time+1);
        const result=await db.put(next,etag);
        if(result.conflict)continue;
        const confirmed=checkEnvelope((await db.get()).envelope);
        if(confirmed.revision<next.revision)continue;
        if(patch.some(x=>!same(x.to,record(confirmed.state,confirmed.state.weeks[week],x.id))))return res.status(409).json({code:'conflict'});
        return send(confirmed);
      }
      return res.status(409).json({code:'busy'});
    }catch{return res.status(503).json({code:'drive-unavailable'})}
  };
}
export default createHandler();
