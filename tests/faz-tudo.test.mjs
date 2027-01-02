import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,currentWeek} from '../api/_lib/routes/faz-tudo.mjs';
const origin='https://apresentacoes.agoracons.com.br';
const item=id=>({id,name:'Amostra',unit:'un',bat:false,have:1,goal:2,note:'',g:'Ferramentas'});
const row=(id,v=1)=>({item:{...item(id),have:v},ok:null,bat:null});
const change=(id,value)=>({id,from:row(id),to:row(id,value)});
const clock=()=>new Date('2026-12-31T12:00:00Z');
const week=currentWeek(clock());
function make(extra={}){
 let writes=0,reads=0,tag=0,bump=false;
 let envelope={format:'faz-tudo-v1',state:{items:[item('a'),item('b')],weeks:{},time:10,...extra},revision:1};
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
const url='/api/faz-tudo?view=catalogo';
test('public catalog projects the target, images and battery equipment only',async()=>{
 const photo='0123456789abcdef01234567';
 const s=make({items:[{...item('a'),bat:true,note:'private',have:555},{...item('b'),goal:null}],
   weeks:{[week]:{bat:{a:'Recarregar'},ok:{a:{name:'private'}}}},photoKeys:{a:photo,b:'private.jpg'}});
 for(const test of [false,true]){
   const r=await s.run(null,{url,test});
   assert.equal(r.code,200);
   assert.deepEqual(r.data,{items:[
     {name:'Amostra',g:'Ferramentas',unit:'un',bat:true,quantity:2,photo},
     {name:'Amostra',g:'Ferramentas',unit:'un',bat:false,quantity:null,photo:null}
   ]});
 }
 assert.equal((await s.run(null,{test:false})).code,401);
 assert.equal((await s.run()).data.state.items[0].have,555);
});
test('no public writes, ambiguous views, private fallback, or unauthorized private reads',async()=>{
 const s=make();
 assert.equal((await s.run([change('a',2)],{url,test:false})).code,405);
 assert.equal((await s.run([change('a',2)],{test:false})).code,401);
 assert.equal((await s.run(null,{url:url+'&view=private',test:false})).code,400);
 assert.equal((await s.run(null,{url,headers:{origin:'https://other.local'},test:false})).code,403);
 assert.deepEqual(s.counts,[0,0]);
 const broken=make({items:[{name:'private'}]});
 const r=await broken.run(null,{url,test:false});
 assert.equal(r.code,503);assert.deepEqual(r.data,{code:'catalog-unavailable'});
});
test('published quantity follows saved goals without exposing stock',async()=>{
 const s=make();
 const before=await s.run(null,{url,test:false});
 const c=change('a',400);c.to.item.goal=5;
 assert.equal((await s.run([c])).code,200);
 const after=await s.run(null,{url,test:false});
 assert.equal(before.data.items[0].quantity,2);assert.equal(after.data.items[0].quantity,5);
 before.data.items[0].quantity=5;assert.deepEqual(before.data,after.data);
});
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

test('hardware group accepts counts; catalog shows only its target',async()=>{
 const part={...item('plug'),g:'Parafusos e fixadores',name:'Bucha de expansão',goal:50,have:null};
 const s=make({items:[part]});
 const from={item:part,ok:null,bat:null};
 const to={...from,item:{...part,have:11}};
 const saved=await s.run([{id:part.id,from,to}]);
 assert.equal(saved.code,200);
 const result=await s.run(null,{url,test:false});
 assert.equal(result.code,200);
 assert.deepEqual(result.data.items,[{g:part.g,name:part.name,unit:'un',quantity:50,bat:false,photo:null}]);
});

test('a counted item without a target can be checked, saved with other edits, and unchecked',async()=>{
 const from={...row('a'),item:{...item('a'),goal:null,have:null}};
 const to={item:{...from.item,have:0},ok:{name:from.item.name,goal:null,have:0},bat:null};
 const other=row('b',3);other.item.bat=true;other.bat='Pronta';
 const s=make({items:[from.item,item('b')]});
 const patch=[{id:'a',from,to},{id:'b',from:row('b'),to:other}];
 assert.equal((await s.run(patch)).code,200);
 const saved=(await s.run()).data.state;
 assert.deepEqual(saved.weeks[week].ok.a,to.ok);
 assert.equal(saved.items[0].goal,null);
 assert.equal(saved.weeks[week].bat.b,'Pronta');
 assert.equal((await s.run([{id:'a',from:to,to:{...to,ok:null}}])).code,200);
 assert.equal((await s.run()).data.state.weeks[week].ok.a,undefined);
});
test('checks require a count and the same target, count and name as the item',async()=>{
 const s=make();
 const from=row('a');
 for(const [have,ok] of [[null,{have:null,goal:null}],[1,{have:1,goal:2}],[1,{have:0,goal:null}],[1,{have:1,goal:null,name:'Outro'}]]){
   const to={item:{...from.item,have,goal:null},ok:{name:from.item.name,...ok},bat:null};
   assert.equal((await s.run([{id:'a',from,to}])).code,400);
 }
 assert.deepEqual(s.counts,[0,0]);
});
