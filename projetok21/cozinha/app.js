'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)],btn=(name,ico,title)=>'<button data-'+name+'>'+icon(ico)+title+'</button>';
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[k]||ICONS.Box)+'</svg>'}
$$('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
let timer;
function toast(t){$('#msg').textContent=t;$('#msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#msg').hidden=true,3500)}
const T=THREE, V=(x,y,z)=>new T.Vector3(x,z,-y), clamp=T.MathUtils.clamp, pi=Math.PI, DEG=pi/180, $stage=$('#stage'),view=$('#view'), mm=x=>Number(x.toFixed(1)).toLocaleString('pt-BR'), mob=()=>innerWidth<=870&&innerHeight>570, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const labels=["Cozinha e gourmet","Da torre às bancadas","Paneleiros e geladeira","Nicho e luz de trabalho","Distribuição interna","Área gourmet"];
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
const state={photo:0,mode:'model',step:0,hidden:new Set(['pontos']),idx:0},m=state,scene=new T.Scene(),boxes=[],pivots=[],pins=[],ray=new T.Raycaster(),cube=new T.BoxGeometry(),edges=new T.EdgesGeometry(cube),hair=new T.LineBasicMaterial({color:0x302b21,transparent:true,opacity:.33}),cam=new T.OrthographicCamera(-1,1,1,-1,10,75000);
let renderer,controls,press,valid=false,dirty=true,prev=0,flags={},fade=0;
const tones={mdf:0xada196,madeira:0xcd996b,metal:0x514b46,glow:0xffdea0,stone:0x42403d,black:0x222422,glass:0x1c2224,dark:0x101416,inox:0xbfbdb7,silver:0xa2a5a5,support:0xe09346,socket:0xf87c4a,water:0x3090ca};
const materials={};for(const [k,color] of Object.entries(tones))materials[k]=new T.MeshStandardMaterial({color,roughness:k==='glass'?.22:.65,metalness:k==='inox'?.27:.03,emissive:k==='glow'?0xffb761:0});
const texture=document.createElement('canvas');texture.width=512;texture.height=256;let ctx=texture.getContext('2d');
ctx.fillStyle='#fff6e6';ctx.fillRect(0,0,512,256);
for(let i=0;i<800;i++){ctx.strokeStyle='rgba(125,70,29,'+Math.random()*.23+')';ctx.beginPath();const y=Math.random()*256;ctx.moveTo(0,y);ctx.bezierCurveTo(155,y+4,292,y-4,512,y);ctx.stroke()}
materials.madeira.map=new T.CanvasTexture(texture);
const layers={porta:'Portas',corpo:'Caixas e prateleiras',vista:'Vistas e faixas',madeira:'Nichos em Freijó',ferro:'Perfis e dobradiças',eletros:'Eletrodomésticos',bancada:'Pedras e cubas',saia:'Rodapés',pes:'Pés',apoio:'Apoio a verificar',grelha:'Grelhas',led:'Perfis de LED',pontos:'Pontos da parede'};
function box(g,b,c,l,ref,outline=true){
 const [x,y,z,u,v,w]=b,a=new T.Mesh(cube,materials[c]),p=V((x+u)/2,(y+v)/2,(z+w)/2);
 if(g!==scene)p.sub(g.position);
 a.position.copy(p);a.scale.set(u-x,w-z,v-y);g.add(a);
 if(outline)a.add(new T.LineSegments(edges,hair));a.userData={ref,l,home:p.clone()};boxes.push(a);return a
}
for(const p of MODEL.parts){
 let [x,y,z,u,v,w]=p.b,g=scene,layer=p.door?'porta':p.c==='madeira'?'madeira':/^[FV]|^T0/.test(p.id)?'vista':'corpo';
 if(p.door){g=new T.Group();g.position.copy(V(p.side==='E'?x:u,y,z));scene.add(g);pivots.push({g,p,a:0,open:false})}
 for(const b of (p.cells||[p.b]))box(g,b,p.c,layer,p);
 if(p.handle)box(g,p.handle,'metal','ferro',p);
 if(p.metal)for(const b of p.metal){box(g,b,'inox','ferro',p);let xc=p.side==='E'?x+12:u-12;box(scene,[xc-7,v+1,b[2]+3,xc+7,v+53,b[5]-3],'metal','ferro',{id:p.id,n:'Calço da dobradiça'})}
}
for(const p of MODEL.extra){
 const b=p.b.slice();
 if(p.layer==='eletros' && b[0]<2400){b[1]-=86;b[4]-=86;b[0]+=2.5;b[3]+=2.5}
 const a=box(scene,b,p.c,p.layer,p,p.s!=='rod');if(p.s==='rod')a.geometry=new T.CylinderGeometry(.5,.5,1,16);
}
scene.add(new T.HemisphereLight(0xfff9f2,0xf5ece4,1.58));
for(let [pos,pow,color] of [[[1,2,3],1.27,0xfffaf1],[[-3,2,-1],1.1,0xeaf4ff]]){const key=new T.DirectionalLight(color,pow);key.position.set(...pos);scene.add(key)}
const cams=[['Visão geral',3350,1470,7600,3540,13,11],['Elevação',3367,1463,7100,3200,0,0],['Paneleiros',1120,1480,3000,3170,-16,6],['Torre',2790,1450,1870,3120,14,3],['Bancadas',4890,1350,3970,3110,-9,9],['Área gourmet',5980,1510,2020,3170,-13,9],['Pés e bases',3510,462,7200,1570,9,-12],['Tomada e água',3350,529,1570,1100,0,0],['Nicho e registros',4780,1766,3930,920,0,5],['Encontro B4',5880,578,1370,1040,160,17]];
function fit(){
 if(!valid)return;let w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h);let c=cams[m.idx],a=w/h,
 pad=m.mode==='build'?.81:mob()?.98:.88,bh=Math.max(c[3]/(a*pad),c[4]/(h<485?.54:.71));
 cam.left=-bh*a/2;cam.right=-cam.left;cam.top=bh/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();dirty=true
}
function angle(i){
 if(!valid)return;m.idx=i;let [tag,x,z,w,h,az,el]=cams[i];controls.target.copy(V(x,-325,z-((mob()&&m.mode==='model')?130:25)));
 cam.position.copy(controls.target).add(new T.Vector3(Math.sin(az*DEG),Math.tan(el*DEG),Math.cos(az*DEG)).multiplyScalar(13000));cam.zoom=1;fit();controls.update();$('#cam span').textContent=tag;
 $('#cameraMenu').innerHTML=cams.map(([t],j)=>'<button data-cam="'+j+'" aria-pressed="'+(i===j)+'">'+t+icon(i===j?'Check':'View')+'</button>').join('');dirty=true;
}
function visible(o){let t=o.userData,{ref:p,l}=t;return !m.hidden.has(l)&&!((flags.inside||m.hidden.has('porta'))&&p.door)&&!(flags.drawer&&['I-1','I-2','T01','L01','L02'].includes(p.id))&&!(flags.inside&&['T01','T02','V24','V23'].includes(p.id))}
const general=[[693,2866,'1.214'],[1860,2866,'1.132'],[2776,2866,'700'],[4206,2866,'2.153'],[5366,2926,'166'],[6051,2926,'1.205'],[3350,0,'6.574 mm']];
function markings(){
 $('#labels').innerHTML='';pins.length=0;if(!flags.measure)return;
 let list=mob()&&cam.zoom<1.55&&m.idx<2?[[3350,2926,'6.574 × 2.926 mm'],[4206,876,'876 mm']]:m.idx<2?general:m.idx===3?[[2776,951,'560 × 590'],[2776,1470,'576 × 375'],[2776,435,'T01 · 646 × 346,5']]:m.idx===7?[[3092,425,'Tomada · X 3.092'],[3724,698,'Água · X 3.724']]:m.idx===8?[[4216,1738,'520 × 253'],[6027,1738,'520 × 253']]:m.idx===9?[[5844,793,'B4 · 15 × 15 × 85']]:MODEL.parts.filter(p=>p.door).map(p=>[(p.b[0]+p.b[3])/2,(p.b[2]+p.b[5])/2,p.id+' · '+mm(p.b[3]-p.b[0])]);
 for(const [x,z,t] of list){let a=document.createElement('span');a.className='pin';a.textContent=t;$('#labels').appendChild(a);pins.push([a,V(x,m.idx===9?0:-660,z)])}
}
function tick(ts){
 requestAnimationFrame(tick);if(!valid||m.mode==='gallery'||document.hidden)return;
 let dt=Math.min(.06,(ts-prev)/1000);prev=ts;
 if(flags.spin){controls.autoRotate=true;dirty=true}else controls.autoRotate=false;
 controls.update();
 for(let p of pivots){let a=+p.open;if(p.a!==a){p.a=reduced?a:p.a+clamp(a-p.a,-dt*1.8,dt*1.8);p.g.rotation.y=(p.p.side==='E'?-1:1)*DEG*88*(p.a*p.a*(3-2*p.a));dirty=true}}
 let f=flags.explode?1:0;if(f!==fade){fade=reduced?f:fade+clamp(f-fade,-dt*1.6,dt*1.6);dirty=true}
 if(!dirty)return;dirty=false;
 for(const o of boxes){o.visible=visible(o);let {ref:p,l,home}=o.userData; o.position.copy(home);
 if(fade){o.position.z+=fade*(p.door?520:l==='vista'?245:l==='madeira'?150:l==='eletros'?735:l==='saia'?400:l==='bancada'?250:l==='ferro'?105:0);o.position.y+=fade*(p.b&&p.b[2]>1500?235:l==='pes'?-285:l==='bancada'?130:0);if(p.n?.startsWith('prateleira'))o.position.z+=fade*240}}
 let rects=[];for(const [el,q] of pins){let v=q.clone().project(cam),x=(1+v.x)*view.clientWidth/2,y=(1-v.y)*view.clientHeight/2;
 el.style.left=x+'px';el.style.top=y+'px';el.hidden=false;let r=el.getBoundingClientRect();el.hidden=rects.some(b=>!(b.right+3<r.left||b.bottom+2<r.top||b.left>r.right+3||b.top>r.bottom+2))||x<24||x>view.clientWidth-24||y<20||y>view.clientHeight-20;if(!el.hidden)rects.push(r)}
 renderer.render(scene,cam)
}
const tasks=[
 ['Conferência inicial',7,'Antes de levar as caixas à parede, marque os pontos a partir da origem do levantamento. A primeira vista começa em X 80 mm.',['Verificar a tomada atrás de T01 e a lateral de 25 mm.','Conferir o acesso à água em B1.','Testar a janela de 90 × 140 em P2.'],'A tomada avança 16 mm sobre a projeção da lateral. Suspenda a fixação até confirmar a posição.', 'pontos'],
 ['Gourmet · B4',9,'Vista pelo fundo. A divisória e a travessa traseira ocupam o mesmo volume no canto superior.',['Conferir o encontro em X 5.837,33 a 5.852,33.','Verificar se as peças entregues já têm encaixe.','B4 · Conferir a largura de 80 para 60 mm. Provar a cuba antes de fixar.'],'Interferência de 15 × 15 × 85 mm. O alívio da cuba termina antes desse encontro.','b4'],
 ['Pés e nivelamento',6,'Quatro pés Häfele por apoio. A face inferior das bases F01, F02 e F06 está a 120 mm do piso.',['Separar 28 pés para os sete apoios.','Conferir a peça de apoio sob V09 na torre.','Medir o vão abaixo da pedra em vários pontos.'],'V09 começa a 150 mm. A peça de transição de 30 mm, em laranja, é uma hipótese de apoio fora dos 183 cortes.','feet'],
 ['Paneleiros e geladeira',2,'Alinhe P1 e P2 pela frente. O aéreo A1 ocupa 1.189 mm sobre 1.188 mm de bases.',['Conferir o giro de todas as portas.','Conferir o vão de 1.107 × 1.985 mm.','Identificar N03 sob a prateleira e conferir o apoio.'],'BRO85MK · Frente a 950 mm da parede, folga traseira de 157 mm. Conferir o avanço de 310 mm e o giro.','no'],
 ['Torre quente',3,'A frente T01 sai para dar acesso à tomada. As duas grelhas são independentes. Confira o apoio do forno. A margem vertical interna é de 3 mm.',['Conferir o vão do forno e o do micro-ondas.','Comparar o canal traseiro e a área livre das grelhas com os manuais.','Manter T01 removível.'],'As aberturas indicadas são da moldura. Confirme as exigências dos aparelhos antes de ligá-los.','torre'],
 ['Balcões e pedra',4,'Apoie B1, B2 e B3 sobre F02. B4 fica sobre F06, depois do pilar.',['Conferir 610 + 790 + 753 mm na cozinha.','B2 · A travessa avança 6 mm em planta. Provar a cuba e as presilhas.','Conferir F03 e F07 e a passagem da hidráulica.'],'São apenas 2 mm nominais entre as faixas e a face inferior da pedra.','bases'],
 ['Nichos e iluminação',8,'O freijó do pilar tem 25 mm. Os fundos de inspeção saem pela frente depois de retirada a ripa.',['Conferir a cor da face do pilar com os nichos.','Testar os dois painéis de 520 × 253 mm.','Conferir seis trechos de LED e cinco comandos.'],'Preservar 1 mm livre em cada borda dos painéis removíveis.','niches'],
 ['Frentes e ferragens',1,'Ajuste uma porta de cada tipo antes de repetir as furações. O PDF técnico traz os eixos por folha.',['Conferir 58 retas e 15 curvas UDDI.','Testar os 29 perfis Facetato, incluindo T01.','Verificar as folgas e o giro perto da torre.'],'Teste em retalho. A reta recobre 12 mm no modelo e a tabela com H de 2 mm começa em 15. Confira também as curvas e o giro de A4 junto à torre. Veja MA.03.','all']
];

let done={};try{done=JSON.parse(localStorage.k21Guia||'{}')}catch{}
function sync(){
 dirty=true;flags.doors=pivots.some(q=>q.open);
 $$('[data-action]').forEach(b=>b.setAttribute('aria-pressed',!!flags[b.dataset.action]));
 $('#layerMenu').innerHTML='<div class="mini">EXIBIR CAMADAS</div>'+Object.entries(layers).map(([k,n])=>'<button data-layer="'+k+'" aria-pressed="'+(!m.hidden.has(k))+'">'+n+(!m.hidden.has(k)?'✓':'○')+'</button>').join('');
 markings()
}
function reset(){clearTimeout(timer);$('#msg').hidden=true;flags={};pivots.forEach(p=>p.open=false);m.hidden=new Set(['pontos']);$('#details').hidden=true;sync()}
function step(n){
 m.step=n;let [title,idx,intro,checks,warning,opt]=tasks[n];
 reset();if(['feet','bases','b4','pontos'].includes(opt))m.hidden.add('saia');
 if(['bases','b4','pontos','torre'].includes(opt))['bancada','eletros'].forEach(s=>m.hidden.add(s));
 if(['niches','pontos','b4','torre'].includes(opt)){m.hidden.delete('pontos');flags.drawer=true}
 if(['bases','b4','pontos'].includes(opt))flags.inside=true;
 flags.measure=['b4','pontos','niches','torre'].includes(opt);
 if(opt==='feet')m.hidden.add('bancada');
 angle(idx);sync();
 $('#guide').innerHTML='<div class="mini">MONTAGEM &nbsp; / &nbsp; 0'+(n+1)+' DE 08</div><h2>'+title+'</h2><p>'+intro+'</p><div class="callout">'+warning+'</div><div class="sm" id="score"></div><div class="prog"><div></div></div>'+checks.map((s,i)=>'<label class="check"><input type="checkbox" data-c="'+(n*3+i)+'" '+(done[n*3+i]?'checked':'')+'>'+s+'</label>').join('')+'<div class="rowbtn"><button data-step="'+(n-1)+'" '+(!n?'disabled':'')+'>Voltar</button>'+(n===7?'<button class="gold" data-mode="model">Ver conjunto</button>':'<button class="gold" data-step="'+(n+1)+'">Próxima</button>')+'</div><div class="steps">'+tasks.map(([s],i)=>'<button data-step="'+i+'" class="'+(n===i?'on':'')+'"><b>0'+(i+1)+'</b>'+s+'</button>').join('')+'</div><button class="guideLink" data-docs="1">Abrir os dois PDFs ↗</button>';
 $('#guide').scrollTop=0;score();
}
function score(){let n=Object.values(done).filter(Boolean).length;$('#score').textContent=n+' de 24 verificações neste aparelho';$('.prog div').style.width=(n/24*100)+'%'}
$('#guide').onchange=e=>{done[e.target.dataset.c]=e.target.checked;try{localStorage.k21Guia=JSON.stringify(done)}catch{toast('Progresso mantido nesta sessão.')}score()};
function pop(id){for(let k of ['cameraMenu','layerMenu'])$('#'+k).hidden=k!==id||!$('#'+k).hidden;$('#cam').setAttribute('aria-expanded',!$('#cameraMenu').hidden)}
function mode(k){
 if(k!=='gallery'&&!valid){toast('O navegador não iniciou o 3D. Consulte as imagens ou os PDFs.');return}
 m.mode=k;document.body.classList.remove('model','build','gallery');document.body.classList.add(k);pop();reset();
 $('#guide').hidden=k!=='build';$('#gallery').hidden=k!=='gallery';
 $$('nav button').forEach(b=>{b.classList.toggle('on',b.dataset.mode===k);b.setAttribute('aria-pressed',b.dataset.mode===k)});
 $('#hint').textContent=k==='gallery'?'Amplie com a roda ou com dois dedos':'Arraste para girar · Amplie com a roda · Toque em uma porta para abrir';
 $('h1').textContent='Cozinha e gourmet';$('#sub').textContent='Parede de 6,574 m · 28 portas';
 if(k==='gallery')showPhoto(m.photo);else if(k==='build')step(m.step);else angle(0)
}
function act(k){
 if(k==='full'){document.body.classList.toggle('full');if(!document.fullscreenElement&&document.body.classList.contains('full'))document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen();return}
 if(m.mode==='gallery'){if(k==='reset')showPhoto(m.photo);else galleryZoom(k==='zoom'?1.2:1/1.2);return}
 if(k==='reset'){m.mode==='build'?step(m.step):mode('model');return}
 if(k==='layers')return pop('layerMenu');
 if(['out','zoom'].includes(k)){cam.zoom=clamp(cam.zoom*(k==='zoom'?1.27:1/1.27),.3,15);cam.updateProjectionMatrix()}
 else if(k==='doors'){m.hidden.delete('porta');flags.inside=false;let o=!pivots.every(p=>p.open);pivots.forEach(p=>p.open=o)}
 else {flags[k]=!flags[k];if(k==='drawer'){if(flags.drawer){m.hidden.delete('pontos');toast('T01 e fundos dos nichos retirados · pontos visíveis')}else m.hidden.add('pontos')}}
 sync()
}
function dialog(help){
 $('#modal section').innerHTML='<div class="mini">008 &nbsp; / &nbsp; EVIDÊNCIAS K21 &nbsp; / &nbsp; R10</div><h2>'+(help?'Como navegar':'Cadernos em PDF')+'</h2>'+(help?'<p>Arraste para girar. Use a roda ou dois dedos para aproximar e o botão direito para deslocar. Toque em uma porta para abrir ou fechar. Selecione outra peça para consultar suas medidas.</p><p>Em Acessos, os painéis de inspeção e as ripas saem de cena. Em Montagem, avance pelas oito etapas. As marcações ficam neste aparelho quando o navegador permite.</p>':'')+'<a class="outlined" href="apresentacao.pdf?v=r10compacta" target="_blank" rel="noopener">'+icon('Images')+'Apresentação · 13 páginas</a><a class="outlined" href="tecnico.pdf" target="_blank" rel="noopener">'+icon('Ruler')+'Montagem · 5 pranchas</a><p>Cozinha e gourmet · R10. A página 5 reúne as chapas e as quantidades por material. A página 8 detalha as ferragens.</p><p>Equipamentos ilustrativos. A simulação abre a 88°. Teste o giro a 105° junto à torre.</p>';$('#modal').showModal()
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
 let p=a.userData.ref;if(p.door){let q=pivots.find(q=>q.p===p);q.open=!q.open;toast(p.door+' · '+p.axes.length+' '+p.hinge.toLowerCase()+'s · '+(p.side==='E'?'esquerda':'direita'));sync();return}
 let b=p.b;if(!b)return;
 const nm=p.id?p.id+' · '+(p.n.startsWith('tamponamento')?'Painel':p.n.replaceAll('_',' ')):layers[p.layer];
 const exact=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:2});
 $('#details').innerHTML='<button class="close" data-dismiss="1" aria-label="Fechar">'+icon('X')+'</button><div class="mini">SELEÇÃO</div><h3>'+nm+'</h3><p>'+(p.id?[0,1,2].map(i=>exact(b[i+3]-b[i])).join(' × ')+' mm<br>Largura × profundidade × altura<br>'+(p.c==='mdf'?'Gianduia Trama':'Louro Freijó'):'Referência visual · fora da lista de chapas')+'</p><div class="sm">Conferir com o caderno técnico.</div>';$('#details').hidden=false
}
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));view.appendChild(renderer.domElement);controls=new OrbitControls(cam,renderer.domElement);controls.maxZoom=15;controls.minZoom=.3;controls.enableDamping=true;controls.autoRotateSpeed=1.4;controls.addEventListener('change',()=>dirty=true);controls.addEventListener('end',markings);
 view.addEventListener('pointerdown',e=>press=[e.clientX,e.clientY]);view.addEventListener('pointerup',select);
 valid=true;$('#loading').remove();new ResizeObserver(fit).observe(view);mode('model');requestAnimationFrame(tick)
}catch(e){console.error(e);valid=false;mode('gallery');toast('3D indisponível. As imagens e os dois PDFs continuam acessíveis.')}
