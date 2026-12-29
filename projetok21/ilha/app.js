'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)],btn=(name,ico,title)=>'<button data-'+name+'>'+icon(ico)+title+'</button>';
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[k]||ICONS.Box)+'</svg>'}
$$('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
let timer;
function toast(t){$('#msg').textContent=t;$('#msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#msg').hidden=true,3500)}
const T=THREE, V=(x,y,z)=>new T.Vector3(x,z,-y), clamp=T.MathUtils.clamp, pi=Math.PI, DEG=pi/180, $stage=$('#stage'),view=$('#view'), mm=x=>Number(x.toFixed(1)).toLocaleString('pt-BR'), mob=()=>innerWidth<=870&&innerHeight>570, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const labels=["Ilha da cozinha","Elevação frontal","Portas e gavetas","Apoios e ferragens","Gaveta superior","Vista de cima"];
let scale=1,dx=0,dy=0,pts=new Map(),prevD;
function setPhoto(){let f=$('#frame');dx=clamp(dx,-(scale-1)*f.clientWidth/2,(scale-1)*f.clientWidth/2);dy=clamp(dy,-(scale-1)*f.clientHeight/2,(scale-1)*f.clientHeight/2);$('#photo').style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'}
function galleryZoom(v){scale=clamp(scale*v,1,6);setPhoto()}
function showPhoto(n){
 state.photo=(n+labels.length)%labels.length;$('#photo').src='vista'+(state.photo+1)+'.webp';$('#photo').alt=labels[state.photo];
 $('h1').textContent=labels[state.photo];$('#sub').textContent='0'+(state.photo+1)+'  /  06';
 $('#film').innerHTML=labels.map((l,i)=>'<button aria-label="'+l+'" class="'+(state.photo===i?'on':'')+'" data-img="'+i+'"><img src="vista'+(i+1)+'.webp" alt=""></button>').join('');scale=1;dx=dy=0;setPhoto()
}
const frameEl=$('#frame');
frameEl.onpointerdown=e=>{frameEl.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);prevD=null};
frameEl.onpointermove=e=>{
 if(!pts.has(e.pointerId))return;
 let [x,y]=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size===1){dx+=e.clientX-x;dy+=e.clientY-y;setPhoto()}else{let [a,b]=pts.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(prevD)galleryZoom(d/prevD);prevD=d}
};
frameEl.onpointerup=frameEl.onpointercancel=e=>pts.delete(e.pointerId);
const state={photo:0,mode:'model',step:0,hidden:new Set(),idx:0},m=state,scene=new T.Scene(),boxes=[],pivots=[],pins=[],ray=new T.Raycaster(),cube=new T.BoxGeometry(),edges=new T.EdgesGeometry(cube),hair=new T.LineBasicMaterial({color:0x302b21,transparent:true,opacity:.33}),cam=new T.OrthographicCamera(-1,1,1,-1,10,75000);
let renderer,controls,press,valid=false,dirty=true,prev=0,flags={},fade=0;
const tones={mdf:0xb6a79d,iron:0x454545,madeira:0xcd996b,metal:0x514b46,glow:0xffdea0,stone:0x42403d,black:0x222422,glass:0x1c2224,dark:0x101416,inox:0xbfbdb7,silver:0xa2a5a5,support:0xe09346,socket:0xf87c4a,water:0x3090ca};
const materials={};for(const [k,color] of Object.entries(tones))materials[k]=new T.MeshStandardMaterial({color,roughness:k==='glass'?.22:.65,metalness:k==='inox'?.27:.03,emissive:k==='glow'?0xffb761:0});

const layers={porta:'Portas',frente:'Frentes das gavetas',gaveta:'Caixas das gavetas',estrutura:'Caixa e divisórias',externo:'Laterais e faixas',perfil:'Perfis Facetato',dob:'Dobradiças',trilho:'Corrediças ocultas',pes:'Pés Häfele'};
const groups={};
function box(g,b,c,l,ref,outline=true){
 const [x,y,z,u,v,w]=b,a=new T.Mesh(cube,materials[c]),p=V((x+u)/2,(y+v)/2,(z+w)/2);
 if(g!==scene)p.sub(g.position);
 a.position.copy(p);a.scale.set(u-x,w-z,v-y);g.add(a);
 if(outline)a.add(new T.LineSegments(edges,hair));a.userData={ref,l,home:p.clone()};boxes.push(a);return a
}

for(const p of MODEL.parts.filter(p=>['porta','frente'].includes(p.tipo))){
 const g=new T.Group(),[x,y,z,u]=p.b;
 if(p.rot)g.position.copy(V(p.rot<0?x:u,y,z));
 scene.add(g);pivots.push(groups[p.ref]={g,p,a:0,open:false})
}
for(const p of [...MODEL.parts,...MODEL.extra]){
 const group=groups[p.ref],fixed=['trilho','dob','extensao'].includes(p.tipo);
 box(group&&!fixed?group.g:scene,p.b,p.mat||'mdf',['movel','extensao'].includes(p.tipo)?'trilho':p.tipo,p)
}
for(const [x,y] of MODEL.feet){
 for(const [r,z,h] of [[30,0,16],[18,16,38],[21,38,109],[30,109,120]]){
 const a=box(scene,[x-r,y-r,z,x+r,y+r,h],'black','pes',{ref:'Pé',n:'Häfele 120 mm'},false);
 a.geometry=new T.CylinderGeometry(.5,.5,1,20)
 }}
scene.add(new T.HemisphereLight(0xfff9f2,0xf5ece4,1.58));
for(let [pos,pow,color] of [[[1,2,3],1.27,0xfffaf1],[[-3,2,-1],1.1,0xeaf4ff]]){const key=new T.DirectionalLight(color,pow);key.position.set(...pos);scene.add(key)}

const cams=[['Visão geral',955,475,2410,1510,-26,20],['Elevação',955,464,2170,1110,0,0],['Portas',609,499,1550,1180,-11,11],['Gavetas',1541,490,1300,1250,19,20],['Apoios',955,245,2270,1210,12,-52],['Planta',955,451,2180,1270,0,89.99],['Fundo',955,479,2230,1300,180,7],['Perspectiva',955,492,2650,1750,32,26]];
function fit(){
 if(!valid)return;let w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h);let c=cams[m.idx],a=w/h,
 pad=m.mode==='build'?.81:mob()?.98:.88,bh=Math.max((c[3]+(flags.explode?460:0))/(a*pad),(c[4]+(flags.explode?360:0))/(h<485?.54:.71));
 cam.left=-bh*a/2;cam.right=-cam.left;cam.top=bh/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();dirty=true
}
function angle(i){
 if(!valid)return;m.idx=i;let [tag,x,z,w,h,az,el]=cams[i];controls.target.copy(V(x,-325,z-((mob()&&m.mode==='model')?56:10)));
 cam.position.copy(controls.target).add(new T.Vector3(Math.sin(az*DEG),Math.tan(el*DEG),Math.cos(az*DEG)).multiplyScalar(13000));cam.zoom=1;fit();controls.update();$('#cam span').textContent=tag;
 $('#cameraMenu').innerHTML=cams.map(([t],j)=>'<button data-cam="'+j+'" aria-pressed="'+(i===j)+'">'+t+icon(i===j?'Check':'View')+'</button>').join('');dirty=true;
}

function visible(o){const {ref:p,l}=o.userData;return !m.hidden.has(l)&&!(l==='perfil'&&m.hidden.has(p.ref.startsWith('P')?'porta':'frente'))&&!(flags.inside&&['frente','porta','perfil'].includes(l))}
function markings(){
 $('#labels').innerHTML='';pins.length=0;if(!flags.measure)return;

 let list=m.idx===4?[[65,65,'65'],[420,65,'420'],[1205,65,'1.205'],[1845,65,'1.845']]:m.idx===3?[[1540,908,'657,5 mm livres'],[1540,510,'676 × 178,5'],[1540,95,'Trilho de 500 mm']]:m.idx===2?[[226,870,'372,17'],[804,870,'770,33'],[526,197,'730,5 mm']]:m.idx===5?[[955,930,'1.910 × 565 mm']]:[[955,995,'1.910 mm'],[54,494,'908 mm'],[1520,522,'4 × 178,5'],[990,30,'Pés de 120 mm']];
 for(const [x,z,t] of list){let a=document.createElement('span');a.className='pin';a.textContent=t;$('#labels').appendChild(a);pins.push([a,V(x,m.idx===6?0:m.idx===4?-400:m.idx===5?-270:-595,z)])}
}
function tick(ts){
 requestAnimationFrame(tick);if(!valid||m.mode==='gallery'||document.hidden)return;
 let dt=Math.min(.06,(ts-prev)/1000);prev=ts;
 if(flags.spin){controls.autoRotate=true;dirty=true}else controls.autoRotate=false;
 controls.update();

 for(const q of pivots){let a=+q.open;if(q.a!==a){
 q.a=reduced?a:q.a+clamp(a-q.a,-dt*1.8,dt*1.8);let r=q.a*q.a*(3-2*q.a);
 if(q.p.rot)q.g.rotation.y=q.p.rot*DEG*87*r;else q.g.position.z=440*r;dirty=true}}
 let f=flags.explode?1:0;if(f!==fade){fade=reduced?f:fade+clamp(f-fade,-dt*1.6,dt*1.6);dirty=true}
 if(!dirty)return;dirty=false;
 for(const o of boxes){o.visible=visible(o);let {ref:p,l,home}=o.userData; o.position.copy(home);

 if(p.tipo==='extensao')o.position.z+=groups[p.ref].g.position.z*.46;
 if(fade){
  o.position.z+=fade*(['porta','frente','perfil'].includes(l)?420:l==='gaveta'?205:l==='trilho'?108:0);
  o.position.y+=fade*(l==='pes'?-190:p.ref==='F09'?155:p.ref==='F08'?-90:0);
  o.position.x+=fade*(p.ref==='V14'?-195:p.ref==='V13'?195:0)
 }}
 let rects=[];for(const [el,q] of pins){let v=q.clone().project(cam),x=(1+v.x)*view.clientWidth/2,y=(1-v.y)*view.clientHeight/2;
 el.style.left=x+'px';el.style.top=y+'px';el.hidden=false;let r=el.getBoundingClientRect();el.hidden=rects.some(b=>!(b.right+3<r.left||b.bottom+2<r.top||b.left>r.right+3||b.top>r.bottom+2))||x<24||x>view.clientWidth-24||y<20||y>view.clientHeight-20;if(!el.hidden)rects.push(r)}
 renderer.render(scene,cam)
}
const tasks=[

 ['Separar as peças',0,'Confira a ilha de frente. V14 fica à esquerda, o gaveteiro à direita.',['34 peças de Gianduia 15 mm','4 peças de Gianduia 25 mm','Separar ferragens por frente'],'Use as etiquetas da central. Preserve os cortes e as fitas.'],
 ['Regular os apoios',4,'Oito pés Häfele de 120 mm sob F08. Eixos a 45 e 400 mm do fundo.',['Verificar os quatro eixos a partir de V14','Medir sob a pedra nos dois extremos','Verificar nível e estabilidade'],'A medida de referência sob a pedra é 910 mm. O móvel nominal tem 908 mm. Confira no local.'],
 ['Montar a caixa',6,'Alinhe as bases pelo fundo. F08 avança 15 mm na frente da caixa.',['Conferir diagonais','Divisórias a 412,17 e 1.197,50 mm de V14','Travessa traseira em pé e frontal deitada'],'Compare a posição das travessas com o cooktop e as instalações.'],
 ['Fechar as laterais',5,'Encaixe V14 e V13 por fora e a faixa F09 por cima, rente às portas.',['Verificar 1.910 mm no conjunto','Conferir as laterais de 25 mm','Conferir F09 de 1.860 × 100 mm'],'Antes de fixar, confira o apoio da pedra e a passagem do gás.'],
 ['Testar as portas',2,'P1 usa duas retas. P2 e P3 usam duas curvas cada. Referência de eixo a 100 mm dos extremos.',['Provar a reta de P1 em amostra','Verificar os calços das curvas','Conferir as duas frestas de 2 mm'],'P1 recobre 12 mm. Valide a combinação com o calço real antes de furar.'],
 ['Conferir os trilhos',3,'Separe quatro pares ocultos UDDI de 500 mm. Veja o corte ampliado em MA.04.',['Vão livre de 657,5 mm','Caixa externa de 647,5 mm','Fundo elevado 12 mm da base lateral'],'Os 5 mm por lado já foram descontados. Teste uma gaveta com o par físico.'],
 ['Encaixar as gavetas',7,'G1 é a inferior. Posicione a primeira frente a 28 mm da face inferior de F08.',['Repetir o passo de 184 mm','Conferir frestas de 5,5 mm','Testar o acionamento por toque'],'A animação ilustra o acesso. Teste o curso real uma gaveta por vez.'],
 ['Concluir a montagem',1,'Alinhe os sete perfis Facetato e confira a circulação com as frentes abertas.',['Verificar 14 ponteiras','Provar as portas e todas as gavetas','Conferir o nível e o apoio da pedra'],'Confira a projeção máxima de 589,5 mm com os puxadores.']
];

let done={};try{done=JSON.parse(localStorage.k21IlhaGuiaR10||'{}')}catch{}
function sync(){
 dirty=true;flags.doors=pivots.some(q=>q.p.rot&&q.open);flags.drawer=pivots.some(q=>!q.p.rot&&q.open);
 $$('[data-action]').forEach(b=>b.setAttribute('aria-pressed',!!flags[b.dataset.action]));
 $('#layerMenu').innerHTML='<div class="mini">EXIBIR CAMADAS</div>'+Object.entries(layers).map(([k,n])=>'<button data-layer="'+k+'" aria-pressed="'+(!m.hidden.has(k))+'">'+n+(!m.hidden.has(k)?'✓':'○')+'</button>').join('');
 markings()
}
function reset(){clearTimeout(timer);$('#msg').hidden=true;flags={};pivots.forEach(p=>p.open=false);m.hidden=new Set();$('#details').hidden=true;sync()}
function step(n){
 m.step=n;let [title,idx,intro,checks,warning,opt]=tasks[n];

 reset();flags.measure=[1,3,5].includes(n);
 if(n===2||n===3||n===5){flags.inside=true;m.hidden.add('gaveta')}
 if(n===4)groups.P1.open=true;
 if(n===6)groups.G4.open=true;
 angle(idx);sync();
 $('#guide').innerHTML='<div class="mini">MONTAGEM &nbsp; / &nbsp; 0'+(n+1)+' DE 08</div><h2>'+title+'</h2><p>'+intro+'</p><div class="callout">'+warning+'</div><div class="sm" id="score"></div><div class="prog"><div></div></div>'+checks.map((s,i)=>'<label class="check"><input type="checkbox" data-c="'+(n*3+i)+'" '+(done[n*3+i]?'checked':'')+'>'+s+'</label>').join('')+'<div class="rowbtn"><button data-step="'+(n-1)+'" '+(!n?'disabled':'')+'>Voltar</button>'+(n===7?'<button class="gold" data-mode="model">Ver conjunto</button>':'<button class="gold" data-step="'+(n+1)+'">Próxima</button>')+'</div><div class="steps">'+tasks.map(([s],i)=>'<button data-step="'+i+'" class="'+(n===i?'on':'')+'"><b>0'+(i+1)+'</b>'+s+'</button>').join('')+'</div><button class="guideLink" data-docs="1">Abrir os dois PDFs ↗</button>';
 $('#guide').scrollTop=0;score();
}
function score(){let n=Object.values(done).filter(Boolean).length;$('#score').textContent=n+' de 24 verificações neste aparelho';$('.prog div').style.width=(n/24*100)+'%'}
$('#guide').onchange=e=>{done[e.target.dataset.c]=e.target.checked;try{localStorage.k21IlhaGuiaR10=JSON.stringify(done)}catch{toast('Progresso mantido nesta sessão.')}score()};
function pop(id){for(let k of ['cameraMenu','layerMenu'])$('#'+k).hidden=k!==id||!$('#'+k).hidden;$('#cam').setAttribute('aria-expanded',!$('#cameraMenu').hidden)}
function mode(k){
 if(k!=='gallery'&&!valid){toast('O navegador não iniciou o 3D. Consulte as imagens ou os PDFs.');return}
 m.mode=k;document.body.classList.remove('model','build','gallery');document.body.classList.add(k);pop();reset();
 $('#guide').hidden=k!=='build';$('#gallery').hidden=k!=='gallery';
 $$('nav button').forEach(b=>{b.classList.toggle('on',b.dataset.mode===k);b.setAttribute('aria-pressed',b.dataset.mode===k)});
 $('#hint').textContent=k==='gallery'?'Amplie com a roda ou com dois dedos':'Arraste para girar · Amplie com a roda · Toque em uma porta ou gaveta para abrir';
 $('h1').textContent='Ilha da cozinha';$('#sub').textContent='1,91 m · 3 portas e 4 gavetas';
 if(k==='gallery')showPhoto(m.photo);else if(k==='build')step(m.step);else angle(0)
}
function act(k){
 if(k==='full'){document.body.classList.toggle('full');if(!document.fullscreenElement&&document.body.classList.contains('full'))document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen();return}
 if(m.mode==='gallery'){if(k==='reset')showPhoto(m.photo);else galleryZoom(k==='zoom'?1.2:1/1.2);return}
 if(k==='reset'){m.mode==='build'?step(m.step):mode('model');return}
 if(k==='layers')return pop('layerMenu');
 if(['out','zoom'].includes(k)){cam.zoom=clamp(cam.zoom*(k==='zoom'?1.27:1/1.27),.3,15);cam.updateProjectionMatrix()}

 else if(k==='doors'||k==='drawer'){
  m.hidden.delete(k==='doors'?'porta':'frente');if(k==='drawer')m.hidden.delete('gaveta');flags.inside=false;
  let ps=pivots.filter(q=>!!q.p.rot===(k==='doors')),o=!ps.every(q=>q.open);ps.forEach(p=>p.open=o)
 }else{flags[k]=!flags[k];if(k==='explode')fit()}
 sync()
}
function dialog(help){
 $('#modal section').innerHTML='<div class="mini">008 &nbsp; / &nbsp; EVIDÊNCIAS K21 &nbsp; / &nbsp; R10</div><h2>'+(help?'Como navegar':'Cadernos em PDF')+'</h2>'+(help?'<p>Arraste para girar. Use a roda ou dois dedos para aproximar e o botão direito para deslocar. Toque em uma porta ou gaveta para abrir ou fechar. Selecione outra peça para consultar suas medidas.</p><p>Use Sem frentes para ver as caixas. Em Camadas, oculte as caixas das gavetas para ver os trilhos. Em Montagem, avance pelas oito etapas. As marcações ficam neste aparelho quando o navegador permite.</p>':'')+'<a class="outlined" href="apresentacao.pdf" target="_blank" rel="noopener">'+icon('Images')+'Apresentação · 8 páginas</a><a class="outlined" href="tecnico.pdf" target="_blank" rel="noopener">'+icon('Ruler')+'Montagem · 4 pranchas</a><p>Ilha · R10. A página 5 resume as chapas. A prancha MA.04 mostra o rebaixo e os trilhos ocultos.</p><p>Ferragens e movimentos ilustrativos. Confira o recobrimento de P1 antes de furar.</p>';$('#modal').showModal()
}
$('#docs').onclick=e=>{e.preventDefault();dialog(false)};$('#help').onclick=()=>dialog(true);$('#modal .close').onclick=()=>$('#modal').close();$('#cam').onclick=()=>pop('cameraMenu');
document.addEventListener('click',e=>{
 let d=e.target.closest('button')?.dataset||{};
 if(!e.target.closest('#views,#layerMenu,[data-action=layers]'))pop();
 if(d.cam!==undefined){angle(+d.cam);pop();sync();$('#details').hidden=true}
 if(d.layer){let k=d.layer;m.hidden.has(k)?m.hidden.delete(k):m.hidden.add(k);sync()}
 if(d.mode)mode(d.mode);if(d.action)act(d.action);
 if(d.step!==undefined)step(+d.step);if(d.img!==undefined)showPhoto(+d.img);if(d.slide)showPhoto(m.photo+Number(d.slide));if(d.docs)dialog(false);
 if(d.dismiss)$('#details').hidden=true
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){pop();$('#details').hidden=true;document.body.classList.remove('full')}if(!$('#modal').open&&m.mode==='gallery'&&e.key.startsWith('Arrow'))showPhoto(m.photo+(e.key==='ArrowLeft'?-1:1))});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('full')});
function select(e){
 if(!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5)return;
 const r=view.getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
 let a=ray.intersectObjects(boxes.filter(o=>o.visible),false)[0]?.object;$('#details').hidden=true;if(!a)return;

 const p=a.userData.ref;
 if(groups[p.ref]&&['porta','frente','perfil','gaveta'].includes(p.tipo)){
  const q=groups[p.ref];q.open=!q.open;toast(p.ref+' · '+(q.p.rot?'390,67 × 730,5 mm · 2 '+(p.ref==='P1'?'retas':'curvas'):'676 × 178,5 mm · par oculto de 500 mm'));sync();return
 }
 let b=p.b;const exact=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:2});
 const info=p.tipo==='dob'?'Caneco de 35 mm. Conferir o calço em amostra.':p.mat?'Par UDDI de 500 mm · ver MA.04':b?[0,1,2].map(i=>exact(b[i+3]-b[i])).join(' × ')+' mm':'Oito pés reguláveis sob F08 · ver MA.02';
 $('#details').innerHTML='<button class="close" data-dismiss="1" aria-label="Fechar">'+icon('X')+'</button><div class="mini">'+p.ref+'</div><h3>'+p.n+'</h3><p>'+info+'</p><button class="outlined" data-docs="1">Consultar PDFs</button>';$('#details').hidden=false
}
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));view.appendChild(renderer.domElement);controls=new OrbitControls(cam,renderer.domElement);controls.maxZoom=15;controls.minZoom=.3;controls.enableDamping=true;controls.autoRotateSpeed=1.4;controls.addEventListener('change',()=>dirty=true);controls.addEventListener('end',markings);
 view.addEventListener('pointerdown',e=>press=[e.clientX,e.clientY]);view.addEventListener('pointerup',select);
 valid=true;$('#loading').remove();new ResizeObserver(fit).observe(view);mode('model');requestAnimationFrame(tick)
}catch(e){console.error(e);valid=false;mode('gallery');toast('3D indisponível. As imagens e os dois PDFs continuam acessíveis.')}
