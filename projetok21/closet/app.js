'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)],btn=(name,ico,title)=>'<button data-'+name+'>'+icon(ico)+title+'</button>';
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[k]||ICONS.Box)+'</svg>'}
$$('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
let timer;
function toast(t){$('#msg').textContent=t;$('#msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#msg').hidden=true,3500)}
const T=THREE, V=(x,y,z)=>new T.Vector3(x,z,-y), clamp=T.MathUtils.clamp, pi=Math.PI, DEG=pi/180, $stage=$('#stage'),view=$('#view'), mm=x=>Number(x.toFixed(1)).toLocaleString('pt-BR'), mob=()=>innerWidth<=870&&innerHeight>570, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const labels=['Reflecta champanhe','Interior do closet','Sapateira esquerda','Sapateira direita','Gaveteiro aberto','Perfis e iluminação'];
ICONS.Sun='<circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>';
$('[data-action=light]').innerHTML=icon('Sun');
let scale=1,dx=0,dy=0,pts=new Map(),prevD;
function setPhoto(){let f=$('#frame');dx=clamp(dx,-(scale-1)*f.clientWidth/2,(scale-1)*f.clientWidth/2);dy=clamp(dy,-(scale-1)*f.clientHeight/2,(scale-1)*f.clientHeight/2);$('#photo').style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'}
function galleryZoom(v){scale=clamp(scale*v,1,6);setPhoto()}
function showPhoto(n){
 state.photo=(n+labels.length)%labels.length;$('#photo').src='vista'+(state.photo+1)+'.webp';$('#photo').alt=labels[state.photo];
 $('h1').textContent=labels[state.photo];$('#sub').textContent='0'+(state.photo+1)+'  /  06  ·  Ilustração com IA';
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
const tones={mdf:0xb1aba4,steel:0x5d5956,champ:0xc8ac83,glass:0xb28e60,glow:0xffdc9a};
const materials={};for(const [k,color] of Object.entries(tones))materials[k]=new T.MeshStandardMaterial({color,roughness:k==='glass'?.22:.65,metalness:k==='inox'?.27:.03,emissive:k==='glow'?0xffb761:0});

Object.assign(materials.glass,{transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide});
const layers={porta:'Portas de vidro',estrutura:'Painéis de MDF',gaveta:'Gavetas e bandejas',trilho:'Reservas das guias',barra:'Cabideiros',led:'Perfis de iluminação'},groups={};
function box(g,b,c,l,ref,outline=true){
 const [x,y,z,u,v,w]=b,a=new T.Mesh(cube,materials[c]),p=V((x+u)/2,(y+v)/2,(z+w)/2);
 if(g!==scene)p.sub(g.position);
 a.position.copy(p);a.scale.set(u-x,w-z,v-y);g.add(a);
 if(outline)a.add(new T.LineSegments(edges,hair));a.userData={ref,l,home:p.clone()};boxes.push(a);return a
}

for(let [ref,p] of Object.entries(MODEL.doors).concat(Object.entries(MODEL.moves).map(([ref,vec])=>[ref,{vec}]))){
 let g=new T.Group();if(p.rot){const [x,y,z]=p.origin;g.position.copy(V(p.s==='E'?600:p.s==='D'?2580:x,p.s==='F'?1780:y,z))}
 scene.add(g);pivots.push(groups[ref]={g,p,a:0,open:false,ref})
}
for(const p of MODEL.parts){let g=groups[p.ref];box(g?g.g:scene,p.b,p.mat,p.tipo,p,p.mat!=='glass'&&p.tipo!=='led')}
let leds=new T.Group();scene.add(leds);
for(const x of [760,1590,2420])for(const z of [1540,2160]){let l=new T.PointLight(0xffcb80,.52,890,1.6);l.position.copy(V(x,x===1590?1660:1150,z));leds.add(l)}
scene.add(new T.HemisphereLight(0xfff9f2,0xf5ece4,1.58));
for(let [pos,pow,color] of [[[1,2,3],1.27,0xfffaf1],[[-3,2,-1],1.1,0xeaf4ff]]){const key=new T.DirectionalLight(color,pow);key.position.set(...pos);scene.add(key)}

const cams=[['Visão geral',1590,1400,3980,3650,-14,19,1190],['Frente',1590,1400,3470,3060,0,0,1190],['Esquerda',300,1400,2640,3080,90,0,1190],['Direita',2880,1400,2640,3080,-90,0,1190],['Gaveteiro',1590,1050,1820,2280,0,7,1780],['Planta',1590,1400,3530,2700,0,89.99,1190],['Fundo',1590,1400,3440,3110,0,0,2060],['Axonométrica',1590,1400,4250,4610,33,38,1190]];
function fit(){
 if(!valid)return;let w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h);let c=cams[m.idx],a=w/h,
 pad=m.mode==='build'?.81:mob()?.98:.88,bh=Math.max((c[3]+(flags.explode?460:0))/(a*pad),(c[4]+(flags.explode?360:0))/(h<485?.54:.71));
 cam.left=-bh*a/2;cam.right=-cam.left;cam.top=bh/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();dirty=true
}
function angle(i){
 if(!valid)return;m.idx=i;let [tag,x,z,w,h,az,el]=cams[i];controls.target.copy(V(x,cams[i][7],z-((mob()&&m.mode==='model')?56:10)));
 cam.position.copy(controls.target).add(new T.Vector3(Math.sin(az*DEG),Math.tan(el*DEG),Math.cos(az*DEG)).normalize().multiplyScalar(13000));cam.zoom=1;fit();controls.update();$('#cam span').textContent=tag;
 $('#cameraMenu').innerHTML=cams.map(([t],j)=>'<button data-cam="'+j+'" aria-pressed="'+(i===j)+'">'+t+icon(i===j?'Check':'View')+'</button>').join('');dirty=true;
}


function visible(o){let {ref:p,l}=o.userData;return !m.hidden.has(l)&&!(flags.inside&&l==='porta')&&!(m.idx===2&&p.s==='D')&&!(m.idx===3&&p.s==='E')&&!(m.idx===6&&p.s!=='F')&&!(m.idx===5&&p.b[2]>=1900)}
function markings(){
 $('#labels').innerHTML='';pins.length=0;if(!flags.measure)return;

 let list=m.idx===5?[[1590,2800,'3.180 × 2.380',2240],[1590,100,'1.980 livres',650],[310,0,'600',760],[2870,0,'600',760]]:m.idx===4?[[1590,890,'1.000 mm',1780],[1590,520,'5 × 150',1780],[1590,1470,'6 nichos',1780]]:m.idx===2||m.idx===3?[[1590,600,'5 bandejas',455],[1590,1075,'Tampa a 1.075',455],[1590,1500,'2 × 417,5',455],[1590,1810,'Barra a 1.800',1320],[1590,2380,'1.760 mm',860]]:[[1590,2840,'3.180 mm',1650],[1590,200,'1.980 livres',700],[1590,1900,'1.900',1800],[520,1400,'2.800 mm',100]];
 for(const [x,z,t,y] of list){let a=document.createElement('span');a.className='pin';a.textContent=t;$('#labels').appendChild(a);pins.push([a,V(x,y,z)])}
}
function tick(ts){
 requestAnimationFrame(tick);if(!valid||m.mode==='gallery'||document.hidden)return;
 let dt=Math.min(.06,(ts-prev)/1000);prev=ts;
 if(flags.spin){controls.autoRotate=true;dirty=true}else controls.autoRotate=false;
 controls.update();

 for(const q of pivots){let a=+q.open;if(q.a!==a){
 q.a=reduced?a:q.a+clamp(a-q.a,-dt*1.8,dt*1.8);let r=q.a*q.a*(3-2*q.a);

 if(q.p.rot)q.g.rotation.y=q.p.rot*DEG*90*r;else q.g.position.copy(V(...q.p.vec)).multiplyScalar(r);dirty=true}}
 let f=flags.explode?1:0;if(f!==fade){fade=reduced?f:fade+clamp(f-fade,-dt*1.6,dt*1.6);dirty=true}
 if(!dirty)return;dirty=false;
 for(const o of boxes){o.visible=visible(o);let {ref:p,l,home}=o.userData; o.position.copy(home);

 if(fade){let j=p.s==='E'?-1:p.s==='D'?1:0;o.position.x+=j*fade*325;o.position.z+=fade*(j?0:-270);o.position.y+=fade*(p.b[2]>=1900?200:0);
 if(l==='porta'||l==='gaveta'){let k=l==='porta'?420:200;o.position.x-=fade*j*k;if(!j)o.position.z+=fade*k}}
 }
 leds.visible=!flags.light&&!m.hidden.has('led');materials.glow.emissive.setHex(leds.visible?0xffb761:0x000000);materials.glow.color.setHex(leds.visible?0xffe0a0:0xaaa499);
 let rects=[];for(const [el,q] of pins){let v=q.clone().project(cam),x=(1+v.x)*view.clientWidth/2,y=(1-v.y)*view.clientHeight/2;
 el.style.left=x+'px';el.style.top=y+'px';el.hidden=false;let r=el.getBoundingClientRect();el.hidden=rects.some(b=>!(b.right+3<r.left||b.bottom+2<r.top||b.left>r.right+3||b.top>r.bottom+2))||x<24||x>view.clientWidth-24||y<20||y>view.clientHeight-20;if(!el.hidden)rects.push(r)}
 renderer.render(scene,cam)
}
const tasks=[

 ['Medir o ambiente',5,'Comece no acesso da suíte, olhando para o gaveteiro.',['Medir 3.180 × 2.380 em três alturas','Conferir o pé-direito de 2.800','Checar a porta de correr e o esquadro'],'A planta R09 prevalece sobre o volume do estudo anterior. Confira as medidas na obra.'],
 ['Nivelar as bases',7,'Monte o fundo primeiro e encoste as alas nos retornos.',['Conferir o nível acabado','Reservar 45 mm para a base inferior','Verificar a faixa de 20 mm na entrada'],'O conjunto ocupa 600 mm em cada lado com as portas fechadas, sem contar as pegas.'],
 ['Conferir o fundo',6,'O módulo central de 1.000 mm divide os dois cantos.',['Marcar eixos a partir da esquerda','Verificar altura de 880 da bancada','Testar os seis vãos de roupas dobradas'],'Conferir reforço, apoios e flexão antes do corte de prateleiras em MDF de 15 mm.'],
 ['Montar as alas',2,'Repita a sapateira no lado direito, invertendo o sentido.',['Verificar cinco bandejas de cada lado','Medir a tampa a 1.075 mm do piso','Medir o encontro de 70 mm no canto'],'A divisória forma dois vãos de 417,5 × 825 mm. O LED passa à frente dela. Abra as duas portas para testar as bandejas, com passo de 200 mm.'],
 ['Ajustar gavetas',4,'Verifique a caixa central com as duas folhas abertas.',['Conferir 890 mm entre apoios','Provar o primeiro par de guias','Testar as cinco frentes de 884 × 150'],'Reservas de trilhos são indicativas. Não furar sem a ficha técnica.'],
 ['Posicionar os perfis',1,'Instale os perfis sob as prateleiras antes de fechar as vistas.',['Conferir 19 trechos de LED','Manter acesso à alimentação','Verificar continuidade das barras em L'],'O botão de sol simula a luz interna. A instalação elétrica precisa de dimensionamento próprio.'],
 ['Apresentar os vidros',0,'Confira as folgas com o fornecedor dos perfis.',['Testar uma folha com o peso real','Abrir um lado do canto por vez','Provar o acesso às bandejas'],'As 12 folhas de giro são um estudo. Verifique o limite de altura do sistema e a necessidade de divisão.'],
 ['Revisar o conjunto',1,'Confirme os materiais e o movimento de cada frente.',['Conferir o acabamento Cinza Fóssil','Revisar a fita e os códigos na central','Validar fixação, luz e alinhamentos'],'Estudo R02. Não emitir pedido a partir das dimensões teóricas.']
];

let done={};try{done=JSON.parse(localStorage.k21ClosetR02||'{}')}catch{}
function sync(){
 dirty=true;flags.doors=pivots.some(q=>q.p.rot&&q.open);flags.drawer=pivots.some(q=>!q.p.rot&&q.open);
 $$('[data-action]').forEach(b=>b.setAttribute('aria-pressed',!!flags[b.dataset.action]));
 $('#layerMenu').innerHTML='<div class="mini">EXIBIR CAMADAS</div>'+Object.entries(layers).map(([k,n])=>'<button data-layer="'+k+'" aria-pressed="'+(!m.hidden.has(k))+'">'+n+(!m.hidden.has(k)?'✓':'○')+'</button>').join('');
 markings()
}
function reset(){clearTimeout(timer);$('#msg').hidden=true;flags={};pivots.forEach(p=>p.open=false);m.hidden=new Set();$('#details').hidden=true;sync()}
function step(n){
 m.step=n;let [title,idx,intro,checks,warning,opt]=tasks[n];


 reset();flags.measure=[0,2,3,4].includes(n);flags.inside=n<6;
 if(n===1)flags.explode=true;if(n===4)groups.FG5.open=true;
 angle(idx);sync();
 $('#guide').innerHTML='<div class="mini">MONTAGEM &nbsp; / &nbsp; 0'+(n+1)+' DE 08</div><h2>'+title+'</h2><p>'+intro+'</p><div class="callout">'+warning+'</div><div class="sm" id="score"></div><div class="prog"><div></div></div>'+checks.map((s,i)=>'<label class="check"><input type="checkbox" data-c="'+(n*3+i)+'" '+(done[n*3+i]?'checked':'')+'>'+s+'</label>').join('')+'<div class="rowbtn"><button data-step="'+(n-1)+'" '+(!n?'disabled':'')+'>Voltar</button>'+(n===7?'<button class="gold" data-mode="model">Ver conjunto</button>':'<button class="gold" data-step="'+(n+1)+'">Próxima</button>')+'</div><div class="steps">'+tasks.map(([s],i)=>'<button data-step="'+i+'" class="'+(n===i?'on':'')+'"><b>0'+(i+1)+'</b>'+s+'</button>').join('')+'</div><button class="guideLink" data-docs="1">Abrir os dois PDFs ↗</button>';
 $('#guide').scrollTop=0;score();
}
function score(){let n=Object.values(done).filter(Boolean).length;$('#score').textContent=n+' de 24 verificações neste aparelho';$('.prog div').style.width=(n/24*100)+'%'}
$('#guide').onchange=e=>{done[e.target.dataset.c]=e.target.checked;try{localStorage.k21ClosetR02=JSON.stringify(done)}catch{toast('Progresso mantido nesta sessão.')}score()};
function pop(id){for(let k of ['cameraMenu','layerMenu'])$('#'+k).hidden=k!==id||!$('#'+k).hidden;$('#cam').setAttribute('aria-expanded',!$('#cameraMenu').hidden)}
function mode(k){
 if(k!=='gallery'&&!valid){toast('O navegador não iniciou o 3D. Consulte as imagens ou os PDFs.');return}
 m.mode=k;document.body.classList.remove('model','build','gallery');document.body.classList.add(k);pop();reset();
 $('#guide').hidden=k!=='build';$('#gallery').hidden=k!=='gallery';
 $$('nav button').forEach(b=>{b.classList.toggle('on',b.dataset.mode===k);b.setAttribute('aria-pressed',b.dataset.mode===k)});
 $('#hint').textContent=k==='gallery'?'Amplie com a roda ou com dois dedos':'Arraste para girar · Amplie com a roda · Toque em uma porta ou gaveta para abrir';
 $('h1').textContent='Closet master';$('#sub').textContent='3,18 × 2,38 m · Cinza Fóssil e champanhe';
 if(k==='gallery')showPhoto(m.photo);else if(k==='build')step(m.step);else angle(0)
}
function act(k){
 if(k==='full'){document.body.classList.toggle('full');if(!document.fullscreenElement&&document.body.classList.contains('full'))document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen();return}
 if(m.mode==='gallery'){if(k==='reset')showPhoto(m.photo);else galleryZoom(k==='zoom'?1.2:1/1.2);return}
 if(k==='reset'){m.mode==='build'?step(m.step):mode('model');return}
 if(k==='layers')return pop('layerMenu');
 if(['out','zoom'].includes(k)){cam.zoom=clamp(cam.zoom*(k==='zoom'?1.27:1/1.27),.3,15);cam.updateProjectionMatrix()}


 else if(k==='doors'||k==='drawer'){
 let v=!flags[k];for(let q of pivots)q.open=false;m.hidden.delete('porta');m.hidden.delete('gaveta');flags.inside=false;
 if(v&&k==='doors'){for(let q of pivots)q.open=!!q.p.rot&&!['P04','P08'].includes(q.ref);toast('Nos cantos, clique na folha lateral para alternar o giro.')}
 if(v&&k==='drawer'){flags.inside=true;for(let key of ['FG5','EB5','DB5'])groups[key].open=true;toast('Toque em outra bandeja ou gaveta para testar.')}
 }else{flags[k]=!flags[k];if(k==='explode')fit()}
 sync()
}
function dialog(help){
 $('#modal section').innerHTML='<div class="mini">008 &nbsp; / &nbsp; EVIDÊNCIAS K21 &nbsp; / &nbsp; R02</div><h2>'+(help?'Como navegar':'Cadernos em PDF')+'</h2>'+(help?'<p>Arraste para girar. Use a roda ou dois dedos para aproximar e o botão direito para deslocar. Toque em uma porta ou gaveta para abrir ou fechar. Selecione outra peça para consultar suas medidas.</p><p>Use Interior para ocultar as portas. Nos cantos, abra uma face por vez. O botão de sol alterna os LEDs. Em Camadas, oculte as caixas das gavetas para ver os trilhos. Em Montagem, avance pelas oito etapas. As marcações ficam neste aparelho quando o navegador permite.</p>':'')+'<a class="outlined" href="apresentacao.pdf" target="_blank" rel="noopener">'+icon('Images')+'Apresentação · 8 páginas</a><a class="outlined" href="tecnico.pdf" target="_blank" rel="noopener">'+icon('Ruler')+'Técnico · 5 pranchas</a><p>Closet master · R02. Veja o estudo das chapas na página 7 e as folhas de vidro na prancha MA.04.</p><p>Ferragens e movimentos ilustrativos. Confirme as ferragens antes de furar.</p>';$('#modal').showModal()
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

 if(groups[p.ref]){
  let q=groups[p.ref],v=!q.open;
  if(q.p.rot){
   const conflict={P04:'P09',P09:'P04',P08:'P12',P12:'P08'}[p.ref];
   if(conflict&&groups[conflict].open){groups[conflict].open=false;toast('Fechando a outra face do canto. Toque novamente.');sync();return}
   pivots.filter(a=>!a.p.rot).forEach(a=>a.open=false);
   toast(p.ref+' · '+q.p.w+' × 2.689 mm · Reflecta')
  }else{
   if(!flags.inside&&!m.hidden.has('porta')){
    let need={E:['P01','P02'],D:['P05','P06'],F:['P10','P11']}[p.s];
    if(need.some(n=>!groups[n].open)){need.forEach(n=>groups[n].open=true);toast('Abrindo o par de portas. Toque novamente na frente.');sync();return}
   }
   pivots.filter(a=>!a.p.rot&&a.ref[0]===p.s).forEach(a=>a.open=false);toast(p.ref+' · '+(p.s==='F'?'Gaveta':'Bandeja')+' · curso ilustrativo')
  }
  q.open=v;sync();return
 }
 let b=p.b;const exact=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:2});

 const info=[0,1,2].map(i=>exact(b[i+3]-b[i])).join(' × ')+' mm · '+(p.mat==='mdf'?'Cinza Fóssil':layers[p.tipo]);
 $('#details').innerHTML='<button class="close" data-dismiss="1" aria-label="Fechar">'+icon('X')+'</button><div class="mini">'+p.ref+'</div><h3>'+p.n+'</h3><p>'+info+'</p><button class="outlined" data-docs="1">Consultar PDFs</button>';$('#details').hidden=false
}
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));view.appendChild(renderer.domElement);controls=new OrbitControls(cam,renderer.domElement);controls.maxZoom=15;controls.minZoom=.3;controls.enableDamping=true;controls.autoRotateSpeed=1.4;controls.addEventListener('change',()=>dirty=true);controls.addEventListener('end',markings);
 view.addEventListener('pointerdown',e=>press=[e.clientX,e.clientY]);view.addEventListener('pointerup',select);
 valid=true;$('#loading').remove();new ResizeObserver(fit).observe(view);mode('model');requestAnimationFrame(tick)
}catch(e){console.error(e);valid=false;mode('gallery');toast('3D indisponível. As imagens e os dois PDFs continuam acessíveis.')}
