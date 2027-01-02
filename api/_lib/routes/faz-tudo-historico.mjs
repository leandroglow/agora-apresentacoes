import {isDeepStrictEqual} from 'node:util';
import {randomUUID} from 'node:crypto';
import {DriveInventoryStore} from '../inventory-store.mjs';
import {getGoogleDriveAccessToken} from '../google.mjs';

// Base exclusiva do histórico. O exportador offline do inventário nunca lê esta pasta.
const FILE='1gfHa9iMDaEzSD89ANYZ41WpfUJIJYl1p';
const FOLDER='10jIzVHKuPwFRlBWrWemTB2_pG9VY9n9r';
const MAX=360000;
const check=(ok,code='invalid')=>{if(!ok)throw new Error(code)};
const shape=(o,keys)=>o && typeof o==='object' && !Array.isArray(o) && Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k));
const text=(v,n,required=false)=>{check(typeof v==='string'&&v.length<=n&&(!required||v.trim())&&!v.includes('\0'));return v.trim()};
const uid=x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x);
const mediaId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{10,110}$/.test(x);
const day=(x,optional=true)=>{
  if(optional&&x==='')return '';
  check(typeof x==='string'&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x);
  return x;
};
const prefix='data:image/jpeg;base64,';
function jpeg(data){
  check(typeof data==='string'&&data.startsWith(prefix)&&data.length<=MAX*4/3+prefix.length);
  const b=Buffer.from(data.slice(prefix.length),'base64');
  check(b.length>=64&&b.length<=MAX&&b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217&&prefix+b.toString('base64')===data);
  return b;
}
function normalize(kind,r,prev,env){
  check(uid(r?.id));
  const id=r.id;
  if(kind==='property'){
    check(shape(r,['id','name','address','contact','phone','notes']));
    return {id,name:text(r.name,180,true),address:text(r.address,300),contact:text(r.contact,120),phone:text(r.phone,40),notes:text(r.notes,2000)};
  }
  check(shape(r,['id','propertyId','date','area','category','title','work','technician','status','materials','warranty','followUp','notes','photos']));
  check(uid(r.propertyId)&&env.properties.some(p=>p.id===r.propertyId)&&(!prev||prev.propertyId===r.propertyId));
  check(['Concluído','Pendente','Retorno agendado'].includes(r.status));
  check(Array.isArray(r.materials)&&r.materials.length<=60&&Array.isArray(r.photos)&&r.photos.length<=6);
  const date=day(r.date,false),warranty=day(r.warranty),followUp=day(r.followUp);
  check((!warranty||warranty>=date)&&(!followUp||followUp>=date)&&(r.status!=='Retorno agendado'||followUp));
  const materials=r.materials.map(m=>{
    check(shape(m,['name','qty','unit'])&&Number.isFinite(m.qty)&&m.qty>0&&m.qty<=999999);
    return {name:text(m.name,150,true),qty:m.qty,unit:text(m.unit,30,true)};
  });
  const seen=new Set();
  const photos=r.photos.map(p=>{
    check(['Antes','Depois','Registro'].includes(p?.stage));
    if(shape(p,['data','stage']))return {bytes:jpeg(p.data),stage:p.stage};
    check(shape(p,['id','stage'])&&mediaId(p.id)&&!seen.has(p.id)&&prev?.photos.some(x=>x.id===p.id));
    seen.add(p.id);
    return {id:p.id,stage:p.stage};
  });
  return {id,propertyId:r.propertyId,date,area:text(r.area,120),category:text(r.category,120),title:text(r.title,180,true),
    work:text(r.work,5000),technician:text(r.technician,120),status:r.status,materials,warranty,followUp,notes:text(r.notes,3000),photos};
}
async function driveRequest(url,options={}){
  const token=await getGoogleDriveAccessToken();
  const r=await fetch(url,{...options,headers:{...options.headers,Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(23000)});
  if(!r.ok)throw Error('drive-unavailable');
  return r;
}
const drivePhotos={
  async put(bytes){
    const tag='ft'+randomUUID();
    const metadata={name:'FT-'+randomUUID()+'.jpg',mimeType:'image/jpeg',parents:[FOLDER]};
    const body=Buffer.concat([Buffer.from('--'+tag+'\r\nContent-Type: application/json; charset=utf-8\r\n\r\n'+JSON.stringify(metadata)+'\r\n--'+tag+'\r\nContent-Type: image/jpeg\r\n\r\n'),bytes,Buffer.from('\r\n--'+tag+'--\r\n')]);
    const r=await driveRequest('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,size,parents&supportsAllDrives=true',
      {method:'POST',headers:{'Content-Type':'multipart/related; boundary='+tag},body});
    const obj=await r.json();
    check(mediaId(obj.id)&&Number(obj.size)===bytes.length&&obj.parents?.includes(FOLDER),'drive-unavailable');
    return obj.id;
  },
  async get(id){
    const url='https://www.googleapis.com/drive/v3/files/'+id+'?supportsAllDrives=true&';
    const meta=await (await driveRequest(url+'fields=parents,mimeType,size,trashed')).json();
    check(meta.parents?.includes(FOLDER)&&!meta.trashed&&meta.mimeType==='image/jpeg'&&Number(meta.size)<=MAX,'not-found');
    return Buffer.from(await (await driveRequest(url+'alt=media')).arrayBuffer());
  }
};
function verify(e){
  check(e?.version===1&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Array.isArray(e.properties)&&Array.isArray(e.visits),'invalid-base');
  check(e.properties.every(p=>uid(p?.id))&&e.visits.every(v=>uid(v?.id)&&uid(v?.propertyId)&&
    Array.isArray(v.photos)&&v.photos.every(p=>mediaId(p?.id))),'invalid-base');
  for(const v of e.visits){day(v.date,false);day(v.followUp);day(v.warranty)}
  return e;
}
function result(e){return {revision:e.revision,properties:e.properties,visits:e.visits}}
export async function history(req,res,{historyStore,photoStore=drivePhotos,clock,query}){
  try{
    const db=historyStore||new DriveInventoryStore({fileId:FILE});
    const {envelope,etag}=await db.get();
    const e=verify(envelope);
    if(query.has('photo')){
      const id=query.get('photo');
      check(req.method==='GET'&&query.getAll('photo').length===1);
      check(mediaId(id)&&e.visits.some(v=>v.photos.some(p=>p.id===id)),'not-found');
      const b=await photoStore.get(id);
      return res.status(200).json({data:prefix+b.toString('base64')});
    }
    if(req.method==='GET')return res.status(200).json(result(e));
    check(req.method==='PUT'&&/^application\/json\b/i.test(req.headers['content-type']||''));
    let body=req.body;
    if(typeof body==='string'){try{body=JSON.parse(body)}catch{throw Error('invalid')}}
    check(shape(body,['revision','kind','record'])&&Buffer.byteLength(JSON.stringify(body))<3400000);
    const {revision,kind,record}=body;
    check(['property','visit'].includes(kind)&&Number.isSafeInteger(revision));
    if(e.revision!==revision)return res.status(409).json({code:'conflict'});
    const next=structuredClone(e);
    const rows=kind==='property'?next.properties:next.visits;
    const index=rows.findIndex(r=>r.id===record?.id),prev=rows[index];
    const r=normalize(kind,record,prev,next);
    if(kind==='visit'){
      r.photos=await Promise.all(r.photos.map(async p=>p.bytes?{id:await photoStore.put(p.bytes),stage:p.stage}:p));
    }
    r.updatedAt=clock().toISOString();r.createdAt=prev?.createdAt||r.updatedAt;
    if(index<0)rows.push(r);else rows[index]=r;
    next.revision++;
    let saved=await db.put(next,etag);
    if(saved.conflict){
      const latest=await db.get();
      if(isDeepStrictEqual(latest.envelope,envelope))saved=await db.put(next,latest.etag);
    }
    if(saved.conflict)return res.status(409).json({code:'conflict'});
    const confirmed=verify((await db.get()).envelope);
    const match=(kind==='property'?confirmed.properties:confirmed.visits).find(x=>x.id===r.id);
    if(confirmed.revision<next.revision||match?.updatedAt!==r.updatedAt)return res.status(409).json({code:'conflict'});
    return res.status(200).json(result(confirmed));
  }catch(e){
    if(e.message==='not-found')return res.status(404).json({code:'not-found'});
    if(e.message==='invalid')return res.status(400).json({code:'invalid'});
    if(e.status===413)return res.status(413).json({code:'too-large'});
    return res.status(503).json({code:'history-unavailable'});
  }
}
