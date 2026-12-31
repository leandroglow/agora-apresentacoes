import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,currentWeek} from '../api/_lib/routes/faz-tudo.mjs';
const origin='https://apresentacoes.agoracons.com.br';
const item=id=>({id,name:'Amostra',unit:'un',bat:false,have:1,goal:2,note:'',g:'Ferramentas'});
const row=(id,v=1)=>({item:{...item(id),have:v},ok:null,bat:null});
const change=(id,value)=>({id,from:row(id),to:row(id,value)});
const clock=()=>new Date('2026-12-31T12:00:00Z');
const week=currentWeek(clock());
function make(){
 let writes=0,reads=0,tag=0,bump=false;
 let envelope={format:'faz-tudo-v1',state:{items:[item('a'),item('b')],weeks:{},time:10},revision:1};
 const store={async get(){reads++;return {envelope:structuredClone(envelope),etag:String(tag)}},async put(n,etag){
   if(bump){bump=false;tag++;return{conflict:true}}
   assert.equal(etag,String(tag));writes++;tag++;envelope=structuredClone(n);return {};
 }};
 const authorize=async(req,res)=>{if(req.test)return true;res.status(401).json({});return null};
 const app=createHandler({store,authorize,clock});
 return {async run(changes,opts={}){
   const res={setHeader(){},status(c){this.code=c;return this},json(o){this.data=o;return this},end(){return this}};
   await app({headers:{origin,'content-type':'application/json'},method:changes?'PUT':'GET',body:{changes,week},test:true,...opts},res);
   return res;
 },get counts(){return [reads,writes]},set race(v){bump=v}};
}
test('Monday in Brasilia, independently of server timezone',()=>{
 assert.equal(currentWeek(new Date('2027-01-04T02:59:00Z')),'2026-12-28');assert.equal(currentWeek(new Date('2027-01-04T03:00:00Z')),'2027-01-04');
});
test('rejects untrusted origins, malformed edits and old weeks before Drive',async()=>{
 const s=make();
 assert.equal((await s.run(null,{headers:{origin:'https://example.com'}})).code,403);
 assert.equal((await s.run(null,{test:false})).code,401);
 assert.equal((await s.run([change('a',-1)])).code,400);
 assert.equal((await s.run([change('__proto__',2)])).code,400);
 assert.equal((await s.run([change('a',2)],{body:{week:'2020-01-06'}})).code,409);
 assert.deepEqual(s.counts,[0,0]);
});
test('preserves unrelated concurrent edits and rejects conflicts',async()=>{
 const s=make();s.race=true;
 assert.equal((await s.run([change('a',2)])).code,200);
 assert.equal((await s.run([change('b',3)])).code,200);
 assert.equal((await s.run([change('a',4)])).code,409);
 assert.equal((await s.run([change('a',2)])).code,200);
 assert.deepEqual((await s.run()).data.state.items.map(i=>i.have),[2,3]);assert.equal(s.counts[1],2);
});
test('a new item, battery and check are retained after readback and removal',async()=>{
 const s=make();const blank={item:null,ok:null,bat:null};const b=row('battery1');
 b.item.bat=true;b.ok={name:b.item.name,have:1,goal:2};b.bat='Pronta';
 assert.equal((await s.run([{id:'battery1',from:blank,to:b}])).code,200);
 const state=(await s.run()).data.state;assert.deepEqual(state.weeks[week].ok.battery1,b.ok);assert.equal(state.weeks[week].bat.battery1,'Pronta');
 assert.equal((await s.run([{id:'battery1',from:b,to:blank}])).code,200);
 assert.equal((await s.run()).data.state.items.length,2);
});
