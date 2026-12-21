import * as T from './assets/three.module.js';
import { OrbitControls } from './assets/OrbitControls.js';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const host=$('#canvas-host'),stage=$('#stage'),note=$('#description'),hint=$('#hint'),labels=$('#labels'),load=$('#load');
const vec=([x,y,z])=>new T.Vector3(x-6.425,z,12.5-y);
const cams={
 frente:[[1.85,-11.8,6.92],[6.75,5.0,.36],'Entrada pela rua','Do passeio em paver cinza, o caminho de terracota sobe entre a fonte e a oliveira até o hall.'],
 jardim:[[.52,.2,4.9],[4.08,6.94,.38],'Fonte e oliveira','O caminho tem 1,08 m de passagem entre os canteiros da fonte e da oliveira.'],
 corredor:[[11.34,10.87,1.96],[11.94,16.38,.85],'Corredor lateral','Dois canteiros de 60 cm de largura alternam com bancos de 2,20 m. A passagem em paver tem 1,25 m.'],
 fundos:[[3.09,19.49,2.18],[3.20,23.43,1.16],'Pátio e pergolado','O piso dos fundos está 19 cm abaixo da casa. O pergolado deixa uma faixa de jardim de 30 cm junto ao muro.'],
 planta:[[6.42,9.65,39],[6.42,9.68,0],'Vista superior','A rua está na parte inferior da planta. Ative as redes para acompanhar o percurso da água.']
};
const state={noite:false,niveis:false,irrigacao:false,drenagem:false,guias:false,cobertura:false};
let view='frente',cam,renderer,scene,controls,model,hemi,sun,lights,shadows,ray,tech,items=[],pins=[],frame=0,pending=0;
const theme={irrigacao:0x078ab6,drenagem:0xe96017,guias:0xfdba31};
function request(){if(!pending)pending=requestAnimationFrame(draw)}
function draw(){
 pending=0;cam.updateMatrixWorld();renderer.render(scene,cam);
 const w=host.clientWidth,h=host.clientHeight,occupied=[];
 for(const pin of pins){
  const p=pin.pos.clone().project(cam),x=(p.x+1)*w/2,y=(1-p.y)*h/2;
  const el=pin.el,bw=el.offsetWidth/2,bh=el.offsetHeight/2;
  if(state.niveis){
   const start=pin.pos.x>0?1:-1,high=h-(w<740?99:78)-bh;
   let found=false;
   const shifts=[[0,0],[0,-1],[0,1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2],[2,1],[2,-1],[-2,1],[-2,-1],[3,0],[-3,0]];
   if(p.z>-1&&p.z<1&&x>0&&x<w&&y>0&&y<h-60)for(const [a,b]of shifts){
    const u=x+start*(bw*2+5)*a,v=y+(bh*2+4)*b;
    if(u<bw+4||u>w-bw-4||v<bh+4||v>high||(v<62&&(u<205||u>w-104)))continue;
    if(occupied.some(([i,j,c,d])=>Math.abs(i-u)<c+bw+3&&Math.abs(j-v)<d+bh+2))continue;
    occupied.push([u,v,bw,bh]);el.style.left=u+'px';el.style.top=v+'px';
    const line=pin.line;line.style.left=x+'px';line.style.top=y+'px';
    line.style.width=Math.hypot(u-x,v-y)+'px';line.style.transform='rotate('+Math.atan2(v-y,u-x)+'rad)';line.hidden=!a&&!b;
    found=true;break;
   }
   if(!found)pin.line.hidden=true;
   el.style.visibility=found?'visible':'hidden';continue;
  }
  let show=p.z>-1&&p.z<1&&x>=bw&&y>bh&&x<w-bw&&y<h-bh;
  if(show&&((y<61&&(x<198||x>w-100))||y>h-(w<740?95:74)))show=false;
  if(show&&occupied.some(([a,b,c,d])=>Math.abs(a-x)<c+bw+1&&Math.abs(b-y)<d+bh+1))show=false;
  if(show){occupied.push([x,y,bw,bh]);el.style.left=x+'px';el.style.top=y+'px'}
  el.style.visibility=show?'visible':'hidden';
 }
}
function setSize(){
 const w=host.clientWidth,h=host.clientHeight;
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio));renderer.setSize(w,h);
 cam.aspect=w/h;cam.updateProjectionMatrix();request();
}
function go(id){
 view=id;const [eye,target,name,desc]=cams[id],p=vec(eye),t=vec(target),asp=cam.aspect;
 let factor=1,angle=43;
 if(id==='planta'){factor=(asp<1?1.35:1.22)*Math.max(1,.53/asp);angle=43}
 else if(asp<1.35){
  if(id==='frente'||id==='jardim'){factor=Math.min(1.82,Math.max(1,1.12/asp));angle=asp<.85?51:43;if(asp<.85&&id==='frente'){t.y-=1.1;p.y-=1.1}}
  if(id==='fundos'){angle=asp<.95?75:54}
  if(id==='corredor'){angle=asp<.95?59:49}
 }
 if(id==='fundos'&&asp>=1.35)angle=52;cam.fov=angle;cam.updateProjectionMatrix();
 if(view==='planta'&&asp<1){t.z+=1.22;p.z+=1.22}
 cam.position.copy(p.sub(t).multiplyScalar(factor).add(t));controls.target.copy(t);controls.update();
 $('#viewIndex').textContent='0'+(Object.keys(cams).indexOf(id)+1)+' / 05';$('#viewname').textContent=name;
 all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===id));
 sync();
}
function pin(text,xyz,color){
 const el=document.createElement('span');el.textContent=text;el.style.background=color;const line=document.createElement('i');line.hidden=true;labels.append(line,el);pins.push({pos:vec(xyz),el,line});
}
function sync(){
 const net=state.irrigacao||state.drenagem,diagram=net||state.niveis||state.guias;
 const dark=state.noite;
 stage.classList.toggle('night',dark);lights.visible=dark;shadows.visible=!diagram;
 sun.intensity=dark?.29:2.07;sun.color.set(dark?0xa1c3ff:0xffefd7);
 hemi.intensity=dark?.64:1.92;hemi.color.set(dark?0x99b3ee:0xfffcfa);hemi.groundColor.set(dark?0x564737:0xe2d7c5);
 scene.fog.color.set(dark?0x182534:0xe9e8df);
 renderer.shadowMap.needsUpdate=true;
 items.forEach(o=>{
  const {s,mat,source,lit}=o.userData;
  o.visible=s==='cobertura'?!state.cobertura:s==='plantas'?!diagram||view!=='planta':true;
  if(s==='irrigacao'||s==='drenagem')o.visible=false;
  if(s==='pergolado'&&net&&view==='planta')o.visible=false;
  if(o.name.includes('Vidro')){mat.emissive.set(dark?0xc67a35:0x000000);mat.opacity=dark?.75:.5}
  if(lit)mat.emissive.set(dark?0xffc66c:0x362616);
  if(!source)return;
  mat.color.copy(source);if(diagram){mat.color.lerp(new T.Color(0xf2f0e6),.42)}
 });
 for(const o of tech.children)o.visible=!!state[o.userData.key];
 labels.replaceChildren();pins=[];
 if(state.niveis){
  const priority=['Casa','G1','Hall','G0','P','Fundos','Corredor','P4','P2','P1','P3','B1','D','E','J1','V2','V1','V3'];
  for(const q of model.levels.slice().sort((a,b)=>(priority.includes(a.name)?priority.indexOf(a.name):100)-(priority.includes(b.name)?priority.indexOf(b.name):100))){
   pin(q.name+'  '+String(q.cm).replace('.',',').replace('-','−')+' cm',[q.x,q.y,q.z+.065],'#37342df2');
  }
 }
 if(state.irrigacao){model.net.saidas.forEach((p,i)=>{const coupled=state.drenagem&&[5,6,7,9].includes(i);pin(String(i+1).padStart(2,'0')+(coupled?' + R':''),p,coupled?'linear-gradient(105deg,#086480 48%,#b14515 49%)':'#086480')});pin('Caixa',model.net.caixa,'#086480')}
 if(state.drenagem){if(!state.irrigacao)model.net.ralos.forEach((p,i)=>pin('R'+['08','10','07','06'][i],p,'#aa4212'));pin('Guia',model.net.guia,'#aa4212')}
 if(dark&&!diagram)model.lights.forEach((p,i)=>{if(view==='planta')pin('L'+String(i+1).padStart(2,'0'),p,'#764607')});
 all('[data-toggle]').forEach(b=>b.setAttribute('aria-pressed',state[b.dataset.toggle]));
 $('[data-toggle="cobertura"] span').textContent=state.cobertura?'Ver telhado':'Retirar telhado';
 const notes=[];
 if(net)notes.push((state.irrigacao?'Azul · 10 saídas de água. ':'')+(state.drenagem?'Laranja · 4 ralos e coletor até a guia. ':'')+'Profundidades ilustrativas.');
 if(state.niveis)notes.push('Níveis em centímetros a partir da casa. Aproxime para ver mais cotas.');
 if(state.guias)notes.push('Guias junto ao jardim · 52,62 m. As quatro transições adicionais dependem de conferência.');
 if(dark)notes.push('Iluminação proposta · posições e fachos a confirmar em obra.');
 note.textContent=notes.join(' ')||cams[view][3];
 hint.hidden=diagram||view!=='frente'||dark;request();
}
function softMap(warm){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
 const colors=warm?['#ffdf9aff','#ffb35466','#e89a3d10','#e3872b00']:['#23190d77','#23190d55','#23190d19','#23190d00'];
 colors.forEach((col,i)=>g.addColorStop([0,.22,.64,1][i],col));x.fillStyle=g;x.fillRect(0,0,128,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function extras(){
 lights=new T.Group();shadows=new T.Group();scene.add(lights,shadows);
 const glow=softMap(true),shadow=softMap(false);
 for(const [x,y,z,w,d]of [[2.68,6.07,-.023,1.8,1.8],[6.09,5.19,-.23,2.4,2.3],[3.2,23.3,.019,4.5,3],[12.41,15.92,.017,1.1,2.75],[12.41,21.25,.017,1.1,2.75]]){
  const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.copy(vec([x,y,z]));shadows.add(o);
 }
 const sources=[];
 model.lights.forEach(([x,y,z],i)=>{
  const p=vec([x,y,z+(i<14?.28:0)]);sources.push(p);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,opacity:.84,depthWrite:false,blending:T.AdditiveBlending}));
  sprite.position.copy(p);sprite.scale.setScalar(i<14?.67:i>=18?.47:1.25);lights.add(sprite);
 });
 for(const o of items){
  const mat=o.material;
  mat.onBeforeCompile=shader=>{
   shader.uniforms.hotspots={value:sources};shader.uniforms.isNight={get value(){return state.noite?1:0}};
   shader.vertexShader='varying vec3 sitePos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nsitePos = (modelMatrix * vec4(transformed,1.)).xyz;');
   shader.fragmentShader='varying vec3 sitePos; uniform float isNight; uniform vec3 hotspots[21];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(isNight>.5){
      float acc=0.;
      for(int k=0;k<21;k++){vec3 del=sitePos-hotspots[k];float rho=dot(del,del);
       if(k<16){acc+=max(0.,1.-rho/3.8)/(.18+rho);}
       else if(k<18){acc+=max(0.,1.-rho/6.)/(.5+rho)*2.*smoothstep(.2,.92,abs(del.y)/max(.05,sqrt(rho)));}
       else{acc+=max(0.,1.-rho/20.)*max(.12,-del.y)/(.42+rho)*3.;}
      }
      outgoingLight+=diffuseColor.rgb*vec3(1.,.575,.225)*acc*.58;
    }
    #include <opaque_fragment>`);
  };
 }
}
function stroke(path,key,r){
 const points=path.map(vec).filter((p,i,a)=>!i||p.distanceTo(a[i-1])>.00005);
 const curve=new T.CurvePath();for(let i=1;i<points.length;i++)curve.add(new T.LineCurve3(points[i-1],points[i]));
 const o=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,Math.ceil(curve.getLength()/.065)),r,6,false),new T.MeshBasicMaterial({color:theme[key],transparent:true,depthTest:false,depthWrite:false}));
 o.userData.key=key;o.renderOrder=10;tech.add(o)
}
function makeBatch(b,maps){
 const positions=b.positions,a=new Float32Array(positions.length),uv=new Float32Array(positions.length*2/3),s=b.system;
 for(let i=0,j=0;i<a.length;i+=3,j+=2){
  a[i]=positions[i]-6.425;a[i+1]=positions[i+2];a[i+2]=12.5-positions[i+1];
  if(b.material.includes('Tijolo')){uv[j]=positions[i]/1.2;uv[j+1]=positions[i+2]/1.2}else{uv[j]=positions[i]/1.6;uv[j+1]=positions[i+1]/1.6;}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();
 const color=new T.Color().setRGB(...b.color.map(x=>x/255),T.SRGBColorSpace),map=b.material.includes('Tijolo')?maps[2]:s==='paver'?maps[b.material.includes('cinza')?1:0]:null;
 if(b.material==='AC20 | Grama')color.set('#b6b79e');
 if(s==='jardim')color.set('#869f5d');
 if(b.material.includes('Vidro'))color.set('#678b9c');
 const mat=new T.MeshLambertMaterial({color:map?0xffffff:color,map,opacity:b.opacity,transparent:b.opacity<1,depthWrite:b.opacity>.95,side:T.DoubleSide});
 const o=new T.Mesh(g,mat);o.name=b.material;o.castShadow=!['terreno','jardim','paver','guias','irrigacao','drenagem'].includes(s)&&b.opacity>.95;o.receiveShadow=true;
 o.userData={s,mat,source:mat.color.clone(),lit:b.material.includes('Luz proposta')};scene.add(o);items.push(o);
}
async function init(){
 const loader=new T.TextureLoader();
 const [data,...maps]=await Promise.all([fetch('./model/casa-ac20.json?v=ac20-r07').then(r=>r.json()),...['terracota','cinza','tijolo'].map(x=>loader.loadAsync('assets/'+x+'.png'))]);
 if(data.revision!=='R07')throw new Error('Versão incorreta');
 model=data;
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 maps.forEach(map=>{map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());map.colorSpace=T.SRGBColorSpace});
 host.append(renderer.domElement);scene=new T.Scene();scene.fog=new T.FogExp2(0xe9e8df,.004);
 cam=new T.PerspectiveCamera(43,1,.035,240);controls=new OrbitControls(cam,renderer.domElement);
 controls.maxPolarAngle=Math.PI*.497;controls.minDistance=.44;controls.maxDistance=85;controls.zoomToCursor=true;controls.addEventListener('change',request);
 hemi=new T.HemisphereLight();sun=new T.DirectionalLight();sun.position.copy(vec([-9,-7,26]));sun.target.position.copy(vec([6,12,0]));sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:80});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.012;sun.shadow.bias=-.00015;sun.shadow.radius=3;scene.add(hemi,sun,sun.target);
 data.batches.forEach(b=>makeBatch(b,maps));
 const base=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshLambertMaterial({color:0xd8d5c9}));
 base.rotation.x=-Math.PI/2;base.position.y=-3.8;base.receiveShadow=true;scene.add(base);extras();tech=new T.Group();scene.add(tech);
 for(const k of ['irrigacao','drenagem'])for(const v of data.net[k])stroke(v.pontos,k,k==='irrigacao'?.041:.053);
 data.guide.forEach(v=>stroke(v.path,'guias',.04));
 all('[data-view]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.view;
  if(id!=='planta')Object.keys(state).forEach(k=>{if(k!=='noite')state[k]=false});
  else state.cobertura=true;
  go(id);
 });
 all('[data-toggle]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.toggle;state[k]=!state[k];
  if(k==='noite'&&view==='frente'&&state.niveis){state.niveis=false;state.cobertura=false;go('frente');return}
  if(k==='niveis'&&!state[k]&&view==='frente'){state.cobertura=false;go(view);return}
  if(k==='noite'&&state[k]){for(const key of ['niveis','irrigacao','drenagem','guias'])state[key]=false}
  if(['irrigacao','drenagem','guias','niveis'].includes(k)&&state[k]){
   state.noite=false;
   if(k==='niveis'){state.irrigacao=state.drenagem=state.guias=false}
   else state.niveis=false;
   if(k==='guias')state.irrigacao=state.drenagem=false;
   else state.guias=false;
   if(view==='frente'&&k!=='niveis'){state.cobertura=true;go('planta');return}
   if(k==='niveis'&&view==='frente'){
    state.cobertura=true;const at=vec([6.43,4.13,0]);controls.target.copy(at);cam.position.copy(vec([6.43,1.8,Math.max(19,19/cam.aspect)]));controls.update();
   }
  }
  sync();
 });
 $('#reset').onclick=()=>{Object.keys(state).forEach(k=>state[k]=false);go(view)};
 $('#expand').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(stage.requestFullscreen)try{await stage.requestFullscreen()}catch{stage.classList.toggle('full')}
  else stage.classList.toggle('full');
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape')stage.classList.remove('full')});
 host.addEventListener('pointerdown',()=>hint.hidden=true);new ResizeObserver(setSize).observe(host);
 setSize();go('frente');draw();load.hidden=true;window.acReady=true;
 window.acReview=()=>({revision:data.revision,triangles:items.reduce((n,a)=>n+a.geometry.attributes.position.count/3,0),view,state,markers:pins.length});
}
init().catch(e=>{console.error(e);load.textContent='Não foi possível abrir o 3D. Consulte as imagens abaixo ou baixe o SketchUp.'});
