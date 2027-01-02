import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../api/_lib/routes/faz-tudo.mjs';

const origin = 'https://apresentacoes.agoracons.com.br';
const jpeg = 'data:image/jpeg;base64,/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAADAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAB//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/ALAALEp//9k=';
const property = { id:'00000000-0000-4000-8000-000000000001', name:'Casa do Lago', address:'Rua Exemplo, 10', contact:'Leandro', phone:'', notes:'' };
const visit = (photos=[]) => ({
  id:'00000000-0000-4000-8000-000000000002', propertyId:'00000000-0000-4000-8000-000000000001', date:'2027-01-02', area:'Cozinha',
  category:'Hidráulica', title:'Troca de sifão', work:'Troca e teste de vazamento',
  technician:'Equipe Ágora', status:'Concluído',
  materials:[{name:'Sifão 40 mm',qty:1,unit:'un'}],
  warranty:'2027-02-02', followUp:'', notes:'Teste realizado', photos
});

function make({authorized=true, conflict=false, initial}={}) {
  let envelope = structuredClone(initial || {version:1, revision:0, properties:[], visits:[]});
  let etag = 'tag-1';
  let writes = 0;
  const photos = new Map();
  const historyStore = {
    async get(){ return {envelope:structuredClone(envelope), etag}; },
    async put(next, expected){
      if(conflict){ conflict=false; return {conflict:true}; }
      if(expected!==etag) return {conflict:true};
      envelope=structuredClone(next); etag='tag-'+(++writes);
      return {conflict:false};
    }
  };
  const photoStore = {
    async put(bytes){ const id='0123456789abcdef01234567'; photos.set(id,Buffer.from(bytes)); return id; },
    async get(id){ return photos.get(id) || null; }
  };
  const authorize=async(req,res)=>{ if(authorized) return {sub:'master'}; res.status(401).json({code:'unauthorized'}); return null; };
  const app=createHandler({store:{async get(){return {envelope:{format:'faz-tudo-v1',revision:1,state:{items:[],weeks:{},time:1}}}}},historyStore,photoStore,authorize,clock:()=>new Date('2027-01-02T12:00:00Z')});
  async function run(method='GET',body,query='view=manutencao'){
    const res={setHeader(){},status(c){this.code=c;return this},json(o){this.data=o;return this},end(){return this}};
    await app({method,url:'/api/faz-tudo?'+query,headers:{origin,'content-type':'application/json'},body},res);
    return res;
  }
  return {run, get state(){return envelope}, photoStore};
}

test('historical maintenance requires team authorization and keeps catalog isolated', async()=>{
  const denied=make({authorized:false});
  assert.equal((await denied.run()).code,401);
  const s=make();
  const catalog=await s.run('GET',undefined,'view=catalogo');
  assert.equal(catalog.code,200);assert.deepEqual(catalog.data.items,[]);assert.equal('properties' in catalog.data,false);assert.equal('visits' in catalog.data,false);
  const empty=await s.run();
  assert.equal(empty.code,200);
  assert.deepEqual(empty.data,{revision:0,properties:[],visits:[]});
});

test('creates a property and a visit without photos', async()=>{
  const s=make();
  let r=await s.run('PUT',{revision:0,kind:'property',record:property});
  assert.equal(r.code,200); assert.equal(r.data.revision,1);
  r=await s.run('PUT',{revision:1,kind:'visit',record:visit()});
  assert.equal(r.code,200); assert.equal(r.data.revision,2);
  assert.equal(r.data.properties[0].name,'Casa do Lago');
  assert.equal(r.data.visits[0].materials[0].name,'Sifão 40 mm');
});

test('stores a JPEG photo, returns only its reference in history, and serves it by id', async()=>{
  const s=make({initial:{version:1,revision:1,properties:[property],visits:[]}});
  let r=await s.run('PUT',{revision:1,kind:'visit',record:visit([{stage:'Antes',data:jpeg}])});
  assert.equal(r.code,200); assert.equal(r.data.visits[0].photos[0].id,'0123456789abcdef01234567');
  assert.equal(r.data.visits[0].photos[0].stage,'Antes');
  r=await s.run('GET',undefined,'view=manutencao&photo=0123456789abcdef01234567');
  assert.equal(r.code,200); assert.equal(r.data.data,jpeg);
  assert.equal((await s.run('GET',undefined,'view=manutencao&photo=other')).code,404);
});

test('rejects stale revisions, invalid records and too many photos before storing', async()=>{
  const s=make({initial:{version:1,revision:1,properties:[property],visits:[]}});
  assert.equal((await s.run('PUT',{revision:0,kind:'visit',record:visit()})).code,409);
  assert.equal((await s.run('PUT',{revision:1,kind:'visit',record:{...visit(),status:'Aberto'}})).code,400);
  assert.equal((await s.run('PUT',{revision:1,kind:'visit',record:{...visit(),photos:Array.from({length:7},(_,i)=>({stage:'Antes',data:jpeg}))}})).code,400);
  assert.equal(s.state.visits.length,0);
});

test('retries an ETag conflict and preserves the successful record', async()=>{
  const s=make({conflict:true});
  const r=await s.run('PUT',{revision:0,kind:'property',record:property});
  assert.equal(r.code,200);
  assert.equal(r.data.properties[0].id,'00000000-0000-4000-8000-000000000001');
});

test('rejects cross-property history, malformed dates and references to unrelated Drive documents', async()=>{
  const store=make({initial:{version:1,revision:1,properties:[property],visits:[]}});
  for(const patch of [{propertyId:'55555555-5555-4444-9999-111111111111'},{date:'2027-02-29'},{warranty:'2026-01-01'},{photos:[{id:'99999999999999999999',stage:'Depois'}]},{photos:[{stage:'Antes',data:'data:image/jpeg;base64,/9j/'}]},{status:'Retorno agendado',followUp:''},{materials:[{name:'Sifão',qty:-1,unit:'un'}]}]){
    assert.equal((await store.run('PUT',{revision:1,kind:'visit',record:{...visit(),...patch}})).code,400);
  }
  assert.equal((await store.run('GET',undefined,'view=manutencao&photo=99999999999999999999')).code,404);
  assert.equal((await store.run('GET',undefined,'view=manutencao&view=catalogo')).code,400);
  assert.equal(store.state.revision,1);
});
test('no anonymous lookup of a photo or maintenance write, and no private records leaked through the public route',async()=>{
  const s=make({authorized:false,initial:{version:1,revision:1,properties:[property],visits:[]}});
  assert.equal((await s.run('GET',undefined,'view=manutencao&photo=0123456789abcdef01234567')).code,401);
  assert.equal((await s.run('PUT',{revision:1,kind:'visit',record:visit()})).code,401);
  assert.deepEqual((await s.run('GET',undefined,'view=catalogo')).data.items,[]);
  assert.equal(s.state.revision,1);
});
test('editing a visit keeps its photo and does not duplicate it',async()=>{
  const s=make({initial:{version:1,revision:1,properties:[property],visits:[]}});
  const r=await s.run('PUT',{revision:1,kind:'visit',record:visit([{stage:'Antes',data:jpeg}])});
  const updated=await s.run('PUT',{revision:2,kind:'visit',record:{...visit(r.data.visits[0].photos),notes:'Segunda conferência'}});
  assert.equal(updated.data.visits.length,1);
  assert.equal(updated.data.visits[0].notes,'Segunda conferência');
  assert.equal(updated.data.visits[0].photos[0].id,r.data.visits[0].photos[0].id);
});
