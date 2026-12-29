'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)],btn=(name,ico,title)=>'<button data-'+name+'>'+icon(ico)+title+'</button>';
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[k]||ICONS.Box)+'</svg>'}
$$('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
let timer;
function toast(t){$('#msg').textContent=t;$('#msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#msg').hidden=true,3500)}
const T=THREE, V=(x,y,z)=>new T.Vector3(x,z,-y), clamp=T.MathUtils.clamp, pi=Math.PI, DEG=pi/180, $stage=$('#stage'),view=$('#view'), mm=x=>Number(x.toFixed(1)).toLocaleString('pt-BR'), mob=()=>innerWidth<=870&&innerHeight>570, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const names={led:'Perfis de LED',D:'Tamponamento inferior',S:'Apoio do nicho',A04:'Aéreo direito',B04:'Balcão direito',A01:'Aéreo de canto',A02:'Aéreo do cooktop',A03:'Aéreo da janela',B01:'Balcão de canto',B02:'Pia e gaveteiro',B03:'Balcão do cooktop',T01:'Torre quente',T02:'Base da torre',T03:'Aéreo da torre',G01:'Lateral da geladeira',G02:'Armário da geladeira',N:'Nichos em Freijó',M:'Ajustes da torre',V:'Vistas e molduras',top:'Bancada',sink:'Cuba e torneira',fridge:'Brastemp BRM46MK',grille:'Respiro superior',plinth:'Rodapé de granito',eT:'Forno e micro-ondas',hob:'Cooktop',wall:'Janela J4 e paredes',decor:'Decoração'};
const desc={led:'Seis perfis. Sem iluminação sob a geladeira.',D:'Gianduia de 15 mm. Perfil de LED apenas sobre as bancadas.',S:'Apoios do nicho superior.',B04:'Duas portas de 384 mm. P04 e P05 em painéis avulsos. Conferir a função de giro na central.',A04:'Duas portas de 426 mm. Frestas de 3 mm.',B02:'Quatro gavetas de 500 mm, com 12,5 mm de folga por lado. A divisória termina 32,5 mm antes da cuba de referência.',B01:'Canto reto com uma porta de 350,5 mm. Giro de 155° a conferir.',B03:'Três portas de 384 mm. Conferir a divisória interna de 1.007 a 1.022 mm sob o cooktop.',A01:'Canto com uma porta de 330,5 mm e giro de 155° a conferir.',A02:'Três portas de 426 × 821 mm. Fundo e interior em Branco TX.',A03:'Caixaria de 1.723 a 2.550 mm. O tamponamento começa a 1.708 mm, 108 acima da guarnição da janela J4.',T01:'Vão total de 830 mm. Vista de 30 mm somente contra a parede. Ventilação e etiqueta do micro-ondas pendentes.',T02:'Apoio da torre em quatro pés de 120 mm. Preservar o espaço de ventilação.',T03:'Duas portas sob a única grelha aparente.',G02:'Ponta junto à porta de correr em Gianduia. Conferir a troca da lateral M101 na lista do Cortecloud e as fitas da base e do tampo. Ver folha 23.',G01:'Lateral de 15 mm voltada ao cooktop.',N:'MDF de 15 mm com recuo de 10 mm em relação à moldura Gianduia.',M:'Enquadramento dos eletros e separadores internos da torre. Conferir com os manuais.',V:'Acabamento Gianduia Trama. Vista superior de 100 mm.',plinth:'São Gabriel escovado, altura de 120 mm.',fridge:'621 × 1.766 × 721. Acima e junto ao MDF ficam 100 mm. Lado livre com 114 mm. Conferir o condensador, que pode exigir 150 atrás.',top:'São Gabriel escovado. Face inferior a 880 mm e topo a 940 mm do piso.',wall:'Guarnição da janela a 1.600 mm do piso.',sink:'Cuba de referência de 680 × 380 mm. Conferir presilhas e sifão.',hob:'Largura de 730 mm. A partir da face interna de J4, início em 750, eixo em 1.115 e fim em 1.480 mm. Conferir corpo e recorte sobre a divisória de B03.',eT:'Forno de 46 L e micro-ondas de referência PMB38E. Conferir a etiqueta e a ventilação.',grille:'Abertura superior prevista entre 2.460 e 2.550 mm.'};
const short=k=>names[k]?k:k[0], titleFor=k=>names[short(k)]||k;
const state={mode:'model',angle:'all',spin:false,explode:false,inside:false,measure:false,tags:false,solo:null,sel:null,step:0,photo:0,hidden:new Set(['hardware']),only:null,buildGroups:null};
let scene,cam,controls,renderer,dirty=true,animation,fitH=4350,frame=0,last=0,grid,floor,canvas,ready=false;
const groups={},motions=[],panels=[],hardware=[],parts=[],V3=T.Vector3,root=new T.Group(),ray=new T.Raycaster(),uv=new T.Vector2(),pick=[], mats={},cabinet=MODEL.parts;
function grp(parent){let x=new T.Group();parent.add(x);return x}
function group(id){if(!groups[id]){let obj=grp(root);obj.userData.id=id;groups[id]=obj}return groups[id]}
function noise(wood=false){
 const cvs=document.createElement('canvas');cvs.width=512;cvs.height=512;let cx=cvs.getContext('2d'),im=cx.createImageData(512,512),seed=757;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let x=0;x<512;x++){let base=rand()*17;for(let y=0;y<512;y++){
 let j=(y*512+x)*4, v=wood?208+base+7*Math.sin(x*.23+Math.sin(y*.012)*.6)+17*rand()+13*Math.sin(x*.8+2.4*Math.sin(.008*y+.05*x)):185+rand()*70;
 im.data[j]=im.data[j+1]=im.data[j+2]=v;im.data[j+3]=255}}
 cx.putImageData(im,0,0);const a=new T.CanvasTexture(cvs);a.wrapS=a.wrapT=T.RepeatWrapping;a.anisotropy=4;return a
}
function materials(){
 const wood=noise(true),rock=noise(false),cross=wood.clone();cross.center.set(.5,.5);cross.rotation=pi/2;
 for(const [k,col] of Object.entries({w:'#dca16a',wx:'#dca16a',stone:'#363431',white:'#eeeae1',g:'#ad9d91',steel:'#b09e89',silver:'#aeaead',iron:'#292926',black:'#191b1c',glass:'#282c2c',wall:'#e9e5db',ivory:'#fff3df',rust:'#ba7656',sand:'#b69576',sage:'#697854',lit:'#ffe3ac',window:'#fff7dd',foot:'#232422',pin:'#cb793b',curve:'#499d98'})){
 let m=mats[k]=new T.MeshStandardMaterial({color:col,roughness:.72,metalness:0});
 if(k==='w'||k==='wx'){m.map=k==='w'?wood:cross;m.emissive.set('#733908');m.emissiveIntensity=.32}
 if(k==='stone')m.map=rock;
 if(['steel','silver','glass','iron','stone'].includes(k)){m.roughness=.33;m.metalness=.26}
 if(['g','w','wx','white','silver','wall','glass','steel','stone'].includes(k)){
  m.customProgramCacheKey=()=>k;
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 wP; varying vec3 pL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wP=(modelMatrix*vec4(position,1.)).xyz;pL=position;');
   let boost=k==='silver'||k==='steel'?'v*=0.68+0.40*smoothstep(-.5,.2,pL.y)+.22*cos(pL.x*5.+pL.y*1.5);':k==='glass'?'v*=.78+.27*cos(pL.z*4.+pL.y*5.);':k==='w'||k==='wx'?'v*=1.+.27*smoothstep(2600.,2800.,wP.y);':k==='wall'?'v*=.87+.18*smoothstep(0.,2250.,wP.y);':'';
   s.fragmentShader='varying vec3 wP; varying vec3 pL;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float v=0.84+0.15*smoothstep(200.,2300.,wP.y); v*=1.-(.21*exp(-abs(wP.y-940.)/65.)+.18*exp(-abs(wP.y-2550.)/60.))*smoothstep(760.,1100.,wP.x)*(1.-smoothstep(2510.,2760.,wP.x)); v*=1.-.22*exp(-max(0.,wP.x-150.)/360.)*exp(-max(0.,3150.+wP.z)/610.);'+boost+'outgoingLight*=v;\n#include <opaque_fragment>');
  }
 }
 if(k==='window'||k==='lit'){m.emissive.set(col);m.emissiveIntensity=.87}
 }
}
const cube=new T.BoxGeometry(), edges=new T.EdgesGeometry(cube),edgeMat=new T.LineBasicMaterial({color:0x352922,transparent:true,opacity:.38,depthWrite:false}),round=new T.CylinderGeometry(1,1,1,24);
function shape(p,g,ma,pt,scale){
 let o=new T.Mesh(g,mats[ma]);p.add(o);o.position.copy(pt);if(scale)o.scale.copy(scale);
 o.castShadow=true;o.receiveShadow=true;pick.push(o);return o
}
function box(p,b,ma,outline=false){
 const [x,y,z,u,v,w]=b;let o=shape(p,cube,ma==='w'&&w-z<Math.max(u-x,v-y)?'wx':ma,V((x+u)/2,(y+v)/2,(z+w)/2),new V3(u-x,w-z,v-y));
 if(outline){let l=new T.LineSegments(edges,edgeMat);o.add(l)}return o
}
function cyl(p,ma,x,y,z,r,h,ax='z'){
 let o=shape(p,round,ma,V(x+(ax==='x'?h/2:0),y+(ax==='y'?h/2:0),z+(ax==='z'?h/2:0)),new V3(r,h,r));
 if(ax==='x')o.rotation.z=-pi/2;if(ax==='y')o.rotation.x=-pi/2;return o
}
function plantsAndVases(){
 const data=MODEL.shelfDecor, p=group('decor');
 for (const [key,tone] of Object.entries(data.palette)) {
  mats['n_'+key]=new T.MeshStandardMaterial({color:'#'+tone,roughness:key==='creme'?.4:.69,metalness:0,side:T.DoubleSide})
 }
 for (const item of data.sets) {
  const obj=grp(p);obj.name=item.name;obj.userData.shelf=item.bay;
  for(const [key,[points,triangles]] of Object.entries(item.objects)){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>[x,z,-y]),3));
   geo.setIndex(triangles.flat());geo.computeVertexNormals();
   shape(obj,geo,'n_'+key,new V3())
  }
 }
}
function surround(){
 plantsAndVases();
 for(const [id,ma,t,a,[rz,rx]] of MODEL.extra){
 let p=group(id),o;
 if(t==='b'){o=box(p,a,ma);o.rotation.y=rz;o.rotation.x=rx;if(id==='wall'&&(a[0]===3560||a[1]===0))o.userData.sidewall=true}
 if(t==='c')cyl(p,ma,...a);
 if(t==='t')shape(p,new T.TubeGeometry(new T.CatmullRomCurve3(a[0].map(v=>V(...v))),44,a[1],12,false),ma,new V3());
 if(t==='v')shape(p,new T.LatheGeometry(a[3].map(([u,v])=>new T.Vector2(v,u)),32),ma,V(...a));
 if(t==='p'){
  let [x,y,z,h,n]=a;for(let j=0;j<n;j++){let ang=j*2.399,b=new T.Vector3(Math.cos(ang),.4+j%4*.42,Math.sin(ang)).normalize(),len=h*(.40+(j%7)/11);
  let o=shape(p,new T.SphereGeometry(1,7,6),ma,V(x,y,z).addScaledVector(b,len*.47),new V3(h*.061,len*.55,h*.018));o.quaternion.setFromUnitVectors(new V3(0,1,0),b)}
 }
 }
 for(const [id,feet] of Object.entries(MODEL.feet))for(const [x,y] of feet){let obj=grp(group(id));obj.userData.feet=true;for(let [z,r,h] of [[0,24,20],[20,10,34],[54,14,35],[89,19,22],[111,30,9]])cyl(obj,'foot',x,y,z,r,h)}
}
function hinge(p,id,type,x,y,angle){
 let pivot=grp(p),body=grp(pivot);pivot.position.copy(V(x,y,0));body.position.copy(pivot.position).negate();
 const a={id,type,pivot,body,angle,pos:0,on:false};motions.push(a);pivot.userData.motion=a;return a
}
function doorsOf(id,li){
 const a=group(id),doors=[];
 for(const h of MODEL.hinges.filter(h=>h.m===id)){
 let b=h.bbox,d=h.axis,f=1-d,pt=b.slice(0,2);
 pt[d]=b[d+(d?0:3)];pt[f]=b[f+(h.hand<0?3:0)];
 let o=hinge(a,id,'door',...pt,-h.hand*86);
 o.b=b;doors.push(o);o.index=h.door;
 const c=h.kind==='Reta'?'pin':'curve',axis=d?'y':'x',holder=grp(a),leaf=grp(o.body);hardware.push(holder,leaf);
 for(let m of h.xyz){
  let v=m.ctr.slice();v[d]-=d?0:2;cyl(leaf,c,...v,17.5,2,axis);
  let lo=m.plate.slice(),hi=m.plate.slice();lo[d]-=10;hi[d]+=10;lo[f]+=Math.min(0,3*h.hand);hi[f]+=Math.max(0,3*h.hand);lo[2]-=23;hi[2]+=23;
  box(holder,[...lo,...hi],c);
  for(let dz of [-16,16]){let s=m.plate.slice();s[2]+=dz;s[f]+=h.hand===1?3:-5;cyl(holder,'iron',...s,2.5,2,d?'x':'y')}
 }
 }
 if(id==='A01'||id==='B01'){
  let b=li.find(v=>v[0]==='porta_canto')[1];
  let o=hinge(a,id,'corner',b[3],b[1],-155);o.b=b;doors.push(o);

 }
 return doors
}
function build(){
 for(const [id,li] of Object.entries(cabinet)){
 let mod=group(id),doors=doorsOf(id,li),dr=li.filter(([n])=>n==='frente_gaveta').sort((a,b)=>b[1][2]-a[1][2]).map(([,b],i)=>{
  let a=hinge(mod,id,'drawer',0,0,0);a.b=b;a.index=i+1;return a});
 for(const [n,b,k,code,band,length,where] of li){
 let [x,y,z,u,v,w]=b,center=V((x+u)/2,(y+v)/2,(z+w)/2),p=mod,front=n.startsWith('porta_')||n.startsWith('frente_gaveta'),knob=n.startsWith('puxador');
 if(n.includes('gaveta'))p=dr.find(m=>center.y>=m.b[2]&&center.y<=m.b[5]).body;
 else if(front)p=doors.find(o=>o.b.every((v,i)=>v===b[i])).body;

 let piece=grp(p);piece.userData.piece={id,n,b,k,code,band,length,where};parts.push(piece);
 if(n==='grelha'){
  for(let [s,e] of [[2460,2471],[2487,2497],[2513,2523],[2539,2550]])box(piece,[735,115,s,750,885,e],k)
  for(let z0 of [2471,2497,2523])for(let [i,j] of [[115,140],[480,520],[860,885]])box(piece,[735,i,z0,750,j,z0+16],k)


 }else if(n==='painel_recorte'){
  for(let [y0,z0,v0,w0] of [[115,700,885,730],[115,730,214.5,1212],[785.5,730,885,1212],[115,1212,885,1350],[115,1350,220,1718],[780,1350,885,1718],[115,1718,885,1784]])box(piece,[735,y0,z0,750,v0,w0],k);
 }else box(piece,b,k,true);
 if(front){
  panels.push(piece);
  let [_,axis,px,py,pz]=MODEL.knobs.find(([key,d,i,j,l])=>key===id&&i>=x-.01&&i<=u+.01&&j>=y-.01&&j<=v+.01&&l>=z&&l<=w);
  for(let [s,e,r,h] of [[0,16,3.75,12],[16,19,11,20]])box(piece,axis?[px-r,py-e,pz-h,px+r,py-s,pz+h]:[px+s,py-r,pz-h,px+e,py+r,pz+h],'steel')
 } else if(k==='white'&&band==='Gianduia'&&!/fundo|gaveta/.test(n)){
  if(id==='G02'&&['base','tampo'].includes(n)) {box(piece,[u,y,z,u+.25,v,w],'g');box(piece,[x-.25,y,z,x,v,w],'g')}
  if(['T02','T03','B01','B02','A01','A03'].includes(id))box(piece,[u,y,z,u+.25,v,w],'g');else box(piece,[x,y-.25,z,u,y,w],'g');
 }
 }
 }
 surround();
 const dark=new T.ShadowMaterial({color:0x000000,opacity:.28});
 floor=new T.Mesh(new T.PlaneGeometry(14000,14000),dark);floor.rotation.x=-pi/2;floor.position.copy(V(1700,1600,-3));floor.receiveShadow=true;scene.add(floor);
 grid=new T.GridHelper(12000,40,0xaca58f,0xaca58f);grid.material.transparent=true;grid.material.opacity=.065;grid.position.copy(V(1650,1650,-5));scene.add(grid)
}

const views={all:['Visão geral',43,16],sink:['Pia e janela',89,4],hob:['Bancada',2,5],tower:['Torre quente',79,6],draw:['Gaveteiro',68,23],upper:['Aéreos',43,3],shelves:['Nichos',42,6],feet:['Vista inferior',37,-53],above:['Vista superior',28,72]};
const sides=['A03','T01','T02','T03','B02','M10','sink','eT','grille'];
const pKey=k=>k;
const has=(arr,k)=>arr?.some(i=>k===i||k.startsWith(i+'-')||i.length===1&&k.startsWith(i));
function visible(k){
 const st=state;
 if(st.solo){
 if(st.hidden.has('apps')&&['eT','fridge','hob'].includes(k)&&st.solo!==k)return false;
 let id=st.solo;
 return id===k||pKey(k)===id||(id==='T01'&&['T02','T03','grille','eT','V04'].includes(k))||(id==='G02'&&k==='G01')||(short(id)==='N'&&k.startsWith('N'))||(short(id)==='V'&&k.startsWith('V'))
 }
 if(st.angle==='feet'&&!st.buildGroups)return /^B0|^T02|^M0[789]/.test(k);
 if(!st.buildGroups&&['tower','draw'].includes(st.angle)&&k==='wall')return false;
 if(!st.buildGroups&&st.angle==='sink'&&['A02','A04','B03','B04','D02','led','G01','G02','fridge','hob','V01','V02','V03','V06','V21','V19','N15'].includes(k))return false;
 if(!st.buildGroups&&st.angle==='hob'&&(/^(T|M)/.test(k)||['eT','grille','V04','V05'].includes(k)))return false;
 if(!st.buildGroups&&st.angle==='draw'&&['top','sink','hob','decor'].includes(k))return false;
 if(st.angle==='shelves'&&!st.buildGroups&&k==='wall')return false;
 if(!st.buildGroups&&st.angle==='upper'&&k==='wall')return false;
 if(st.buildGroups&&!has(st.buildGroups,k))return false;
 if(st.hidden.has('apps')&&['eT','fridge','hob'].includes(k))return false;
 if(st.hidden.has('top')&&['top','sink','hob'].includes(k))return false;
 if(st.hidden.has('fin')&&/^V/.test(k))return false;
 if(st.explode&&['decor','wall'].includes(k))return false;
 return !st.hidden.has(k)
}
function disp(k){
 if(!state.explode||state.solo)return new V3();
 let id=pKey(k), d=({B02:[-90,-460,60],B01:[-130,80,60],B03:[340,120,60],B04:[600,120,60],A04:[620,160,560],D01:[-150,-440,430],D02:[420,160,430],led:[200,0,315],T01:[-350,-1020,0],T02:[-350,-1020,-280],T03:[-350,-1020,320],A01:[-150,140,560],A02:[420,160,560],A03:[-150,-440,560],G01:[830,120,180],G02:[870,120,540],top:[180,-80,365],sink:[180,-80,365],hob:[180,-80,365],grille:[-350,-1020,340],eT:[410,-1020,0],fridge:[1180,10,0],plinth:[260,-300,-220]})[id];
 return V(...(d||(/^N/.test(k)?[0,0,1030]:[0,0,1390])))
}
function update(){
 for(let [k,o] of Object.entries(groups)){o.visible=visible(k);o.position.copy(disp(k))}
 for(let wall of groups.wall.children)if(wall.userData.sidewall)wall.visible=!['sink','hob'].includes(state.angle);
 for(let obj of parts){
 let {id,n,b}=obj.userData.piece;
 obj.position.set(0,0,0);
 if(state.explode){
 let x=b[3]-b[0],y=b[4]-b[1],z=b[5]-b[2];
 if(/^(porta|puxador|frente_gaveta)/.test(n))obj.position.copy(V(...(sides.includes(id)||id.endsWith('01')&&y>=x?[310,0,0]:[0,-310,0])));
 if(state.solo){let q=groups[id].userData.center;
 if(q&&!n.startsWith('puxador'))obj.position.addScaledVector(V((b[3]+b[0])/2,(b[4]+b[1])/2,(b[5]+b[2])/2).sub(q),.42)
 if(n.startsWith('puxador'))obj.visible=false}
 }
 }
 panels.forEach(o=>o.visible=!state.inside&&!(state.solo&&state.explode&&o.userData.piece.n.startsWith('puxador')));
 hardware.forEach(o=>o.visible=!state.hidden.has('hardware')&&!state.explode);
 floor.visible=grid.visible=!state.solo&&!state.explode&&state.angle!=='feet';
 syncUI();makeLabels();dirty=true
}
function size(){
 let w=view.clientWidth,h=view.clientHeight;if(!w||!h||!renderer)return;
 renderer.setSize(w,h,false);cam.aspect=w/h;
 cam.left=-cam.aspect*fitH/2;cam.right=-cam.left;cam.top=fitH/2;cam.bottom=-fitH/2;cam.updateProjectionMatrix();dirty=true
}
const bounds=(b)=>new T.Box3(V(b[0],b[4],b[2]),V(b[3],b[1],b[5]));
function fit(inst=false){
 if(!ready||state.mode==='gallery')return;
 size();let v=views[state.angle],az=v[1],el=v[2],ids=null;
 if(state.solo){az=sides.includes(state.solo)?67:state.solo.endsWith('01')?42:24;el=14}
 const dir=new V3().setFromSphericalCoords(1,(90-el)*DEG,az*DEG);
 const right=new V3().crossVectors(new V3(0,1,0),dir).normalize(),up=new V3().crossVectors(dir,right);
 let points=[],md=mob(),cw=view.clientWidth,ch=view.clientHeight;
 if(!state.solo&&!state.buildGroups&&!state.explode){
  if(state.angle==='tower')ids=['T01','T02','T03','grille','eT','M10','V04'];
  if(state.angle==='draw')ids=['B02','sink'];
  if(state.angle==='shelves')ids=['N','V'];
  if(state.angle==='upper')ids=['A01','A02','A03','A04','G02','T03','N'];
  if(state.angle==='sink')ids=['B02','A03','T02','T01','T03','V04','N01','N02','A01','B01','V07'];
  if(state.angle==='hob')ids=['A01','A02','A04','B01','B03','B04','G02','fridge','V12','V15','G01']
 }
 root.updateMatrixWorld(true);
 for(let [k,o] of Object.entries(groups)){
 if(!visible(k)||(ids&&!has(ids,k))||k==='decor')continue;
 for(let m of o.children){
 if(!m.visible)continue;
 let b=new T.Box3().setFromObject(m);if(b.isEmpty())continue;
 for(let x of [b.min.x,b.max.x])for(let y of [b.min.y,b.max.y])for(let z of [b.min.z,b.max.z])points.push(new V3(x,y,z))
 }}
 if(!points.length)return;
 let span=d=>{const a=points.map(p=>d.dot(p));return [Math.min(...a),Math.max(...a)]},[l,r]=span(right),[b,t]=span(up),[d1,d2]=span(dir);
 const small=ch<470, tall=md&&state.mode!=='build', compressed=md&&ch<530&&state.mode==='build';
 let top=compressed?52:tall?112:small?21:Math.min(ch*.057,52),bottom=compressed?68:small?80:md?128:151;
 if(state.mode==='build'&&cw<900&&!compressed)top=small?36:87;
 let margin=md?.94:cw<1060?.78:.84;
 if(!md&&(state.angle!=='all'||state.mode==='build'||state.solo))top=small?45:Math.min(ch*.16,127);
 let sp=Math.max((t-b)/Math.max(130,ch-top-bottom)*1.035,(r-l)/(cw*margin));
 let target=right.clone().multiplyScalar((l+r)/2).addScaledVector(up,(b+t)/2+(top-bottom)*sp/2).addScaledVector(dir,(d1+d2)/2);
 fitH=sp*ch;let old=cam.top*2/cam.zoom;size();
 let newPos=target.clone().addScaledVector(dir,10500);
 if(inst||reduced){animation=null;controls.target.copy(target);cam.position.copy(newPos);cam.zoom=1;cam.updateProjectionMatrix();controls.update()}
 else{animation={at:performance.now(),start:cam.position.clone(),a:controls.target.clone(),b:target,end:newPos,z:fitH/old}}
 dirty=true
}
function setView(k,inst=false){
 state.angle=k;state.spin=false;state.solo=null;state.sel=null;
 if(state.mode==='model'&&k==='all'){resetState()}
 if(state.mode==='model'&&k!=='draw')motions.filter(o=>o.type==='drawer').forEach(o=>o.on=false);
 if(state.mode==='model'&&k==='feet')state.measure=true;
 if(state.mode==='model'&&k!=='feet')state.measure=false;
 if(state.mode==='model'){
 state.buildGroups=null;
 if(k==='feet'||k==='above'||k==='shelves')state.explode=false;
 if(k==='shelves'){state.hidden.delete('decor');state.hidden.delete('fin');state.inside=false;motions.forEach(o=>o.on=false)}
 if(k==='draw'){state.inside=false;motions.filter(o=>o.type==='drawer').forEach(o=>o.on=o.index===1)}
 }
 update();fit(inst)
}
function zoom(a){
 if(state.mode==='gallery'){galleryZoom(a);return}
 animation=null;cam.zoom=clamp(cam.zoom*a,.23,10);cam.updateProjectionMatrix();dirty=true
}
function tick(t){
 requestAnimationFrame(tick);let dt=Math.min(80,t-last);last=t;
 if(state.mode==='gallery'||document.hidden)return;
 if(animation){
 let a=animation,f=clamp((t-a.at)/460,0,1),q=f*f*(3-2*f);
 controls.target.lerpVectors(a.a,a.b,q);cam.position.lerpVectors(a.start,a.end,q);
 cam.zoom=a.z+(1-a.z)*q;cam.updateProjectionMatrix();if(f===1)animation=null;dirty=true
 }
 if(state.spin){let o=cam.position.clone().sub(controls.target).applyAxisAngle(new V3(0,1,0),dt*.00024);cam.position.copy(controls.target).add(o);dirty=true}
 for(const m of motions){
 let v=Number(m.on&&!state.explode&&!state.inside);
 if(v===m.pos)continue;
 m.pos=reduced?v:m.pos+clamp(v-m.pos,-dt/630,dt/630);
 let f=m.pos;f=f*f*(3-2*f);
 if(m.type==='drawer')m.pivot.position.x=375*f;else m.pivot.rotation.y=m.angle*f*DEG;
 dirty=true
 }
 controls.update();
 if(!dirty)return;
 if(groups.wall)groups.wall.visible=visible('wall')&&(cam.position.y>controls.target.y-700)&&cam.position.x>0&&cam.position.z>-3150;
 floor.visible=grid.visible=!state.solo&&!state.explode&&state.angle!=='feet'&&cam.position.y>0;
 renderer.render(scene,cam);project();dirty=false
}
function init(){
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 canvas=renderer.domElement;canvas.setAttribute('aria-label','Modelo da cozinha. Toque nas portas e nas gavetas para abrir.');canvas.tabIndex=0;
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 view.append(canvas);scene=new T.Scene();scene.add(root);cam=new T.OrthographicCamera(-2400,2400,2400,-2400,10,42000);
 cam.position.copy(V(8350,-5700,3650));controls=new OrbitControls(cam,canvas);controls.enableDamping=true;controls.dampingFactor=.16;controls.maxZoom=10;controls.minZoom=.23;
 controls.touches={ONE:T.TOUCH.ROTATE,TWO:T.TOUCH.DOLLY_PAN};controls.zoomSpeed=1.12;controls.rotateSpeed=.69;controls.screenSpacePanning=true;
 controls.addEventListener('change',()=>dirty=true);controls.addEventListener('start',()=>{animation=null;if(state.spin){state.spin=false;syncUI()}});
 let sun=new T.DirectionalLight(0xfff6e8,2.04);sun.position.copy(V(4350,-2100,6800));sun.target.position.copy(V(1550,1650,1150));sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-3200,right:3200,bottom:-3000,top:3000,near:500,far:14500});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00012;sun.shadow.normalBias=2.8;sun.shadow.radius=2;
 scene.add(sun,sun.target,new T.HemisphereLight(0xfffaf1,0xd7d3cd,1.77));
 let light=new T.DirectionalLight(0xe5edff,.75);light.position.copy(V(-3000,-2900,2800));scene.add(light);
 let under=new T.PointLight(0xffe2b8,130000,1300,1.9);under.position.copy(V(1790,2880,1450));scene.add(under);
 let glow=new T.PointLight(0xfff1d8,160000,1050,1.9);glow.position.copy(V(515,1710,1345));scene.add(glow);
 materials();build();
 for(let g of Object.values(groups))g.userData.center=new T.Box3().setFromObject(g).getCenter(new V3());
 canvas.addEventListener('pointerdown',startPick);canvas.addEventListener('pointerup',endPick);canvas.addEventListener('pointercancel',()=>down=null);
 $('#loading').hidden=true;ready=true;update();fit(true);new ResizeObserver(()=>{if(view.clientWidth)fit(true)}).observe(view);requestAnimationFrame(tick)
}

const steps=[
 ['Conferência do ambiente','all',null,8,'Pé-direito de 3.000 mm. Nichos de 2.550 a 2.900 e vista superior de 100 mm. Confira as medidas na obra.',['Medir o vão da torre de 830 e o da geladeira de 835.','Conferir a face inferior do granito a 880 e o topo da janela J4 a 1.600.','Localizar água, esgoto, elétrica e pontos de fixação.'],'A R16 é um estudo. Validar as medidas no local antes de cortar ou instalar.'],
 ['Bases e niveladores','feet',['B01','B02','B03','B04','T02'],11,'Veja as bases por baixo, sem piso nem rodapé. Considere quatro pés por módulo de piso.',['Separar 20 pés Häfele de 120 e conferir a flange e os parafusos.','Marcar os centros pela origem comum da folha 11 e conferir as divisórias.','Verificar nível, apoio do canto e estabilidade da torre.'],'O cooktop termina 306 mm antes da união B03/B04. Conferir o recorte sobre a divisória de B03.'],
 ['Balcões e gaveteiro','all',['B','T02'],6,'B01 forma o canto. B02 recebe a cuba e quatro gavetas. B03 e B04 têm cinco portas de 384 sob o cooktop. O cooktop de 730 começa a 750 da parede da janela.',['Conferir esquadro entre B01, B02 e B03 e acesso ao sifão.','Verificar 32,5 entre divisória e cuba, incluindo as presilhas.','Conferir quatro pares de TTS 082 de 500, com 12,5 por lado.'],'O módulo mantém o cadastro de corrediça telescópica. Revisar a furação para roldanas antes de usinar.'],
 ['Torre quente','tower',['T','M','V05','eT'],5,'Confira os recortes com e sem os eletros em Camadas. A vista de 30 fica à esquerda, contra a parede.',['Conferir base T02, laterais e armário superior T03.','Validar o forno Philco 46 L e a etiqueta do micro-ondas.','Conferir a admissão de ar sob a base e a circulação até a grelha superior.'],'PMB38E é referência provisória. Falta definir o apoio do forno e a entrada de ar. A assistência precisa validar a torre antes do corte e do uso.'],
 ['Aéreos e geladeira','upper',['A','G','D','fridge'],3,'Identifique o canto A01, os módulos A02 a A04 e a lateral G01. No G02 conferir a lateral M101 e os retornos de fita Gianduia junto à porta de correr. Ver folha 23.',['Verificar a resistência dos pontos de fixação e a posição das instalações.','Conferir J4 a 1.600, a base de Gianduia a 1.708 e o topo das caixas a 2.550.','Conferir 100 acima, 100 no lado do MDF e 114 junto à porta de correr.'],'O guia pede pelo menos 100 de cada lado, acima e atrás. Se houver condensador externo, reservar 150 atrás.'],
 ['Nichos e vistas','upper',['A','G02','T03','N','S','V05','V06','V07','V08','V09','V10','V11','V12','V13','V14','V15','V16','V17','V18','V19','V20','V21'],4,'A moldura Gianduia acompanha a frente dos aéreos. O miolo amadeirado recua 10.',['Conferir as peças N01 a N15 e o sentido dos veios.','Alinhar a emenda da bancada com a divisória.','Conferir vista superior de 100 e fita amadeirada na borda do nicho.'],'Preservar o respiro da torre. O nicho tem uma divisória visível por parede.'],
 ['Portas e dobradiças','all',['A','B','T02','T03','G02'],9,'Os pontos em cobre indicam retas e os verdes, curvas. Abra as portas e aproxime para ver as marcações internas.',['Separar 34 retas e 10 curvas para as 22 portas comuns.','Testar caneco Ø35, aba de 48 e calço H2 de 32 a 37 da frente.','Conferir os afastamentos da folha 10 e testar os dois cantos em L.'],'O manual mostra 12 de profundidade e a ficha geral, 10,5. Testar em retalho de 15. Prever mais quatro de 155° nos cantos e validar os giros.'],
 ['Acabamento e revisão','all',null,21,'Reúna as partes do conjunto, observe em ambas as paredes e alterne as frentes abertas e fechadas.',['Conferir as juntas de 3 e os 28 puxadores verticais. Testar cada folha e cada gaveta separadamente.','Verificar a estabilidade, os respiros e o acesso à hidráulica.','Ajustar o rodapé de São Gabriel de 120 após o nivelamento.'],'Os movimentos 3D ilustram o projeto. A verificação de colisões e as liberações de montagem são presenciais.']
];
const layers=[['tags','Identificar módulos'],['hardware','Eixos das dobradiças'],['plinth','Rodapé'],['top','Bancada e cuba'],['apps','Eletros'],['fin','Vistas e molduras'],['wall','Paredes e janela'],['led','Perfis de LED'],['decor','Decoração']];
const mainIDs=['A01','A02','A03','A04','B01','B02','B03','B04','G02','T01','T02','T03','N05','N14'];
let marks=[],segments=[];
function makeLabels(){
 const host=$('#labels');host.replaceChildren();marks=[];segments=[];
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');host.append(svg);
 function label(pt,s,id){
 let el=document.createElement(id?'button':'div');el.className='pin'+(id?'':' dim');el.textContent=s;
 if(id){el.title=titleFor(id);el.onclick=()=>detail(id)}host.append(el);marks.push({pt,el,id})
 }
 if(state.tags&&!state.solo)for(let k of mainIDs)if(visible(k)){
 let pt=groups[k].userData.center.clone().add(disp(k));label(pt,k,k)
 }
 if(!state.measure||state.explode)return;
 function dim(a,b,s){
 let l=document.createElementNS(svg.namespaceURI,'path');svg.append(l);
 segments.push({a,b,l});label(a.clone().lerp(b,.5),s+' mm')
 }
 if(state.solo){
 let k=state.solo;let bb=originalBox(k);if(!bb)return;const [x,y,z,u,v,w]=bb;
 if((sides.includes(k)||k[0]==='M'||v-y>u-x&&k[0]==='N')){
 dim(V(u+40,y,w+60),V(u+40,v,w+60),mm(v-y));dim(V(u+40,v+60,z),V(u+40,v+60,w),mm(w-z));dim(V(x,y-45,z),V(u,y-45,z),mm(u-x))
 }else{
 dim(V(x,y-55,w+60),V(u,y-55,w+60),mm(u-x));dim(V(x-70,y-30,z),V(x-70,y-30,w),mm(w-z));dim(V(u+45,y,z),V(u+45,v,z),mm(v-y))
 }
 }else if(state.angle==='feet'){
 dim(V(825,3100,-55),V(2660,3100,-55),'1.835');dim(V(200,950,-55),V(200,2120,-55),'1.170');dim(V(350,165,-55),V(350,835,-55),'670')
 }else if(state.angle==='tower'){
 dim(V(800,70,2570),V(800,900,2570),'830');dim(V(800,935,120),V(800,935,2550),'2.430');dim(V(800,115,1265),V(800,885,1265),'770')
 }else if(state.angle==='draw'){
 dim(V(780,900,855),V(780,2170,855),'1.270');dim(V(780,900,90),V(780,1300,90),'400');dim(V(755,2190,120),V(755,2190,880),'760')
 }else{
 if(state.angle==='hob' && visible('B03') && !state.hidden.has('apps')){
  dim(V(150,2510,1040),V(900,2510,1040),'750');
  dim(V(900,2510,1040),V(1630,2510,1040),'730');
 }
 if(state.angle==='sink' && visible('A03')){
  dim(V(800,2250,0),V(800,2250,1708),'1.708');
  dim(V(800,2250,1708),V(800,2250,2550),'842');
  dim(V(800,2250,2550),V(800,2250,3000),'450')
 }
 if(visible('A03'))dim(V(520,900,2550),V(520,2400,2550),'1.500');
 if(visible('A02'))dim(V(565,2780,2550),V(2710,2780,2550),'2.145');
 if(visible('B03'))dim(V(775,2525,118),V(2710,2525,118),'1.935');
 if(visible('B02'))dim(V(755,900,118),V(755,2170,118),'1.270');
 if(visible('T01'))dim(V(785,70,45),V(785,900,45),'830');
 if(visible('G02'))dim(V(2725,2440,120),V(3560,2440,120),'835');
 if(visible('G02')&&visible('fridge')&&!state.hidden.has('apps'))dim(V(3460,2330,1766),V(3460,2330,1866),'100');
 if(visible('N05'))dim(V(520,50,2550),V(520,50,2900),'350')
 }
}
function project(){
 const W=view.clientWidth,H=view.clientHeight;
 const pt=v=>{let q=v.clone().project(cam);return [(1+q.x)*W/2,(1-q.y)*H/2]};
 for(let m of marks){const [x,y]=pt(m.pt);m.el.style.left=x+'px';m.el.style.top=y+'px';m.el.hidden=x<0||x>W||y<0||y>H}
 for(let {a,b,l} of segments){let [x,y]=pt(a),[u,v]=pt(b),t=Math.atan2(v-y,u-x),i=-5*Math.sin(t),j=5*Math.cos(t);
 l.setAttribute('d','M'+x+','+y+'L'+u+','+v+'M'+(x-i)+','+(y-j)+'l'+2*i+','+2*j+'M'+(u-i)+','+(v-j)+'l'+2*i+','+2*j)}
}
function originalBox(k){
 if(!cabinet[k])return;
 let d=cabinet[k].filter(([n])=>!n.startsWith('puxador')).map(a=>a[1]);return [0,1,2].map(i=>Math.min(...d.map(b=>b[i]))).concat([3,4,5].map(i=>Math.max(...d.map(b=>b[i]))))
}
let down;
function startPick(e){down=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;$('#details').hidden=true}
function endPick(e){
 if(!down||Math.hypot(down[0]-e.clientX,down[1]-e.clientY)>6){down=null;return}down=null;
 let b=canvas.getBoundingClientRect();uv.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(uv,cam);
 for(let rec of ray.intersectObjects(pick,false)){
 let n=rec.object,m,id,hidden=false,pc;
 while(n){if(!n.visible)hidden=true;m=m||n.userData.motion;id=id||n.userData.id;pc=pc||n.userData.piece;n=n.parent}
 if(hidden||!id||id==='decor')continue;
 if(m&&!state.inside&&!state.explode&&!state.tags){
 let opening=!m.on;m.on=opening;
 if(m.type==='corner'&&opening){
  motions.filter(o=>o.id===m.id[0]+'0'+(m.id==='A01'?'2':'3')&&o.index===1).forEach(o=>o.on=false);
  toast('Canto reto · giro de 155° em estudo')
 }
 if(opening&&m.index===1&&['A02','B03'].includes(m.id))motions.filter(o=>o.id===m.id[0]+'01').forEach(o=>o.on=false);
 if(m.type==='drawer'&&opening)motions.filter(h=>h!==m&&h.type==='drawer').forEach(h=>h.on=false);
 syncUI()
 }else detail(id,pc);return
 }
}
function detail(id,pc){
 state.sel=id;const b=originalBox(id);let dim='';
 if(b)dim='<p>Envoltória sem puxadores<br><b>'+[0,1,2].map(i=>mm(b[i+3]-b[i])).join(' × ')+' mm</b> · X / Y / altura</p>';
 let piece=pc&&!pc.n.startsWith('puxador')?'<p>'+pc.n.replaceAll('_',' ')+'<br>'+[0,1,2].map(i=>pc.b[i+3]-pc.b[i]).sort((a,b)=>b-a).map(mm).join(' × ')+' mm</p>':'';
 if(pc)piece+='<p><b>'+pc.code+'</b> · '+({g:'Gianduia Trama',white:'Branco TX',w:'Freijó'}[pc.k]||pc.k)+'<br>'+(pc.band==='-'?'Sem fita':'Fita '+pc.band+' · '+pc.length.toLocaleString('pt-BR')+' m<br>'+pc.where)+'</p>';
 let d=$('#details');d.hidden=false;d.innerHTML='<button class="close" aria-label="Fechar">'+icon('X')+'</button><div class="mini">'+(b?id:'Referência')+'</div><h3>'+titleFor(id)+'</h3>'+dim+'<p>'+(desc[short(id)]||'')+'</p>'+piece+'<button class="outlined" id="solo">'+icon('Focus')+(state.solo?'Voltar ao conjunto':'Isolar no 3D')+'</button>';
 d.querySelector('.close').onclick=()=>d.hidden=true;
 $('#solo').onclick=()=>isolate(state.solo?null:id)
}
function isolate(id){
 state.solo=id;state.spin=false;$('#details').hidden=true;
 if(id){state.angle='all';state.explode=false;state.tags=false;state.inside=false;motions.forEach(m=>m.on=false)}
 update();fit()
}
const saveKey='agora.m14.16.conferencia';let checks={};try{checks=JSON.parse(localStorage.getItem(saveKey)||'{}')}catch{}
const ck=(i,j)=>i+'-'+j,done=i=>steps[i][5].every((t,j)=>checks[ck(i,j)]),total=steps.flatMap(s=>s[5]).length;
function guide(scroll=false){
 let i=state.step,[t,v,g,page,copy,items,note]=steps[i],n=Object.values(checks).filter(Boolean).length,el=$('#guide');
 const ids=Object.keys(cabinet).filter(k=>has(g,k)),hs=MODEL.hinges.filter(h=>i===6||ids.includes(h.m));
 let table=hs.length?'<details><summary>Eixos por porta · mm</summary><p class="sm">Portas da esquerda para a direita. Cotas a partir das bordas acabadas.</p><table class="list"><tr><td>Porta</td><td>Braço</td><td>Eixo</td><td>Base / topo</td></tr>'+hs.map(h=>'<tr><td>'+h.m+' · '+h.door+'</td><td>'+h.kind+' '+h.pos+'</td><td>'+mm(h.dist)+'</td><td>'+h.bot+' / '+h.top+'</td></tr>').join('')+'</table></details>':'';
 let inv=ids.length?'<details><summary>Peças por módulo · mm</summary><p class="sm">Envoltórias antes dos recortes. Toque no código para isolar.</p>'+ids.map(k=>'<button class="link" data-isolate="'+k+'">'+k+' · '+titleFor(k)+'</button><table class="list">'+cabinet[k].filter(([n])=>!n.startsWith('puxador')).map(([n,b])=>'<tr><td>'+n.replaceAll('_',' ')+'</td><td>'+[0,1,2].map(a=>b[a+3]-b[a]).sort((a,b)=>b-a).map(mm).join(' × ')+'</td></tr>').join('')+'</table>').join('')+'</details>':'';
 el.innerHTML='<div class="rown"><div class="mini">Etapa 0'+(i+1)+' / 08</div><span class="sm" id="count">'+n+' de '+total+' conferências</span></div><div class="prog"><div style="width:'+n/total*100+'%"></div></div><h2>'+t+'</h2><p>'+copy+'</p><div class="rowbtn"><button data-step="'+(i-1)+'" '+(!i?'disabled':'')+'>'+icon('ChevronLeft')+'Anterior</button><button data-step="'+(i+1)+'" class="gold">'+(i===7?'Ver conjunto':'Próxima')+icon('ChevronRight')+'</button></div>'+
 items.map((s,j)=>'<label class="check"><input type="checkbox" data-check="'+ck(i,j)+'" '+(checks[ck(i,j)]?'checked':'')+'>'+s+'</label>').join('')+
 '<div class="callout">'+note+'</div><a class="link" target="_blank" rel="noopener" href="manual-r16.pdf#page='+page+'">'+icon('FileText')+'Consultar folha '+page+icon('ArrowUpRight')+'</a>'+table+inv+
 '<div class="steps">'+steps.map((a,j)=>'<button class="'+(j===i?'on':'')+'" data-step="'+j+'"><b>0'+(j+1)+'</b>'+a[0]+'<span style="margin-left:auto" data-done="'+j+'">'+icon(done(j)?'CircleCheck':'ChevronRight')+'</span></button>').join('')+'</div><p class="sm">O progresso fica neste navegador. A lista serve para conferência da montagem.</p><button id="clean" class="link">Desmarcar todas</button>';
 if(scroll)el.scrollTop=0;
 el.querySelectorAll('[data-check]').forEach(box=>box.onchange=()=>{
 checks[box.dataset.check]=box.checked;
 try{localStorage.setItem(saveKey,JSON.stringify(checks))}catch{toast('Progresso mantido apenas enquanto esta página estiver aberta.')}
 let n=Object.values(checks).filter(Boolean).length;$('#count').textContent=n+' de '+total+' conferências';$('.prog div').style.width=n/total*100+'%';$('[data-done="'+i+'"]').innerHTML=icon(done(i)?'CircleCheck':'ChevronRight')
 });
 $('#clean').onclick=()=>{if(confirm('Desmarcar as conferências da cozinha R16 neste navegador?')){checks={};try{localStorage.removeItem(saveKey)}catch{}guide(true)}}
}
function resetState(){
 state.hidden=new Set(['hardware']);state.buildGroups=null;state.solo=null;state.spin=state.tags=state.explode=state.inside=state.measure=false;motions.forEach(m=>m.on=false);$('#details').hidden=true
}
function step(i){
 if(i===8){mode('model');return}
 resetState();state.step=i;state.buildGroups=steps[i][2];state.angle=steps[i][1];
 if(i>0&&i<7)state.tags=true;
 if(i===6){state.hidden.delete('hardware');motions.forEach(h=>h.on=h.type==='door')}
 if(i===2)motions.filter(m=>m.type==='drawer'&&m.index===1).forEach(m=>m.on=true)

 if(i===1||i===3){state.tags=false;state.measure=true}

 guide(true);update();fit()
}
function toggles(type){return motions.filter(m=>(m.type==='drawer')===(type==='drawer')&&groups[m.id].visible)}
function syncUI(){
 let is=state.mode==='gallery',pressed=(btn,flag)=>btn.setAttribute('aria-pressed',!!flag);
 for(let k of ['doors','drawer','inside','explode','spin','measure']){
 let b=$('[data-action='+k+']'),m=['doors','drawer'].includes(k)?toggles(k):null;
 pressed(b,m?m.some(o=>o.on)&&!state.explode&&!state.inside:state[k]);b.disabled=m?!m.length:false
 }
 $stage.classList.toggle('detailview',state.angle!=='all'||!!state.solo);
 $('#cam span').textContent=views[state.angle][0];$('#cameraMenu').innerHTML=Object.entries(views).map(([k,v])=>'<button data-view="'+k+'" aria-pressed="'+(k===state.angle)+'">'+v[0]+(k===state.angle?icon('Check'):'')+'</button>').join('');
 $('#layerMenu').innerHTML='<div class="mini">Visibilidade</div>'+layers.map(([k,t])=>{let yes=k==='tags'?state.tags:!state.hidden.has(k);let allowed=!state.buildGroups||k==='tags'||k==='hardware'||has(state.buildGroups,k)||k==='apps'&&state.buildGroups.some(i=>['fridge','eT','hob'].includes(i))||k==='fin'&&state.buildGroups.some(i=>i[0]==='V');return allowed?'<button data-layer="'+k+'" aria-pressed="'+yes+'">'+t+icon(yes?'Eye':'EyeOff')+'</button>':''}).join('')+'<hr><button data-action="reset">Restaurar vista'+icon('RotateCcw')+'</button>';
 $('#focusbar').hidden=!state.solo;if(state.solo)$('#focusbar').innerHTML='<span>'+titleFor(state.solo)+'</span><button data-action="back">'+icon('ArrowLeft')+'Voltar</button>';
 $('#hint').textContent=is?'Amplie a imagem e arraste para ver detalhes':mob()?'Um dedo gira · Pinça amplia · Toque para abrir':'Arraste para girar · Use a roda para ampliar · Clique nas portas para abrir';
 $('#sub').textContent=state.mode==='build'?'Guia de montagem':state.tags?'Selecione um código para ver a peça':state.measure?'Cotas de referência em milímetros':'Marcenaria sob medida'
}
function pop(k){
 for(let m of ['cameraMenu','layerMenu']){let el=$('#'+m);el.hidden=k!==m||!el.hidden}
 $('#cam').setAttribute('aria-expanded',!$('#cameraMenu').hidden);$('[data-action=layers]').setAttribute('aria-pressed',!$('#layerMenu').hidden)
}
function actions(k){
 if(k==='layers'){pop('layerMenu');return}
 pop();$('#details').hidden=true;
 if(k==='full'){
 document.body.classList.toggle('full');let active=document.body.classList.contains('full');$('[data-action=full]').innerHTML=icon(active?'Minimize':'Maximize');
 if(active)document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen();
 if(ready)fit(true);return
 }
 if(k==='zoom'||k==='out'){zoom(k==='zoom'?1.24:1/1.24);return}
 if(k==='reset'){
 if(state.mode==='gallery'){showPhoto(state.photo);return}
 if(state.mode==='build'){step(state.step);return}
 resetState();setView('all');return
 }
 if(k==='back'){state.explode=false;state.measure=false;if(state.mode==='build')step(state.step);else isolate(null);return}
 if(['doors','drawer'].includes(k)){
 let q=toggles(k),next=!q.some(m=>m.on)||state.inside||state.explode,was=state.explode;
 state.explode=false;state.inside=false;
 q.forEach(m=>m.on=next);update();if(was)fit();
 if(k==='doors'&&next&&q.some(m=>m.type==='corner'))toast('Abertura ilustrativa · conferir o giro de cada canto');
 if(k==='drawer'&&next&&q.length>1)toast('Gavetas em simulação · na obra, abra uma por vez');
 return
 }
 state[k]=!state[k];if(k==='measure'&&state.measure){state.tags=false;state.explode=false;if(state.solo&&!cabinet[state.solo])toast('Cotas disponíveis para os módulos de marcenaria.')}
 if(k==='inside'||k==='explode'){motions.forEach(o=>o.on=false);if(k==='explode'){state.measure=false;state.inside=false}if(k==='inside')state.explode=false}
 update();if(k==='explode'||k==='inside'||k==='measure')fit()
}
const labels=['Cozinha em L','Torre e janela','Geladeira e bancada','Nichos · vasos e plantas','Lateral da torre','G02 · Lateral sem a parede'];
let scale=1,dx=0,dy=0,pts=new Map(),prevD;
function setPhoto(){let f=$('#frame');dx=clamp(dx,-(scale-1)*f.clientWidth/2,(scale-1)*f.clientWidth/2);dy=clamp(dy,-(scale-1)*f.clientHeight/2,(scale-1)*f.clientHeight/2);$('#photo').style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'}
function galleryZoom(v){scale=clamp(scale*v,1,6);setPhoto()}
function showPhoto(n){
 state.photo=(n+labels.length)%labels.length;$('#photo').src='vista'+(state.photo+1)+'.webp?r=16';$('#photo').alt=labels[state.photo];
 $('h1').textContent=labels[state.photo];$('#sub').textContent='0'+(state.photo+1)+'  /  06';
 $('#film').innerHTML=labels.map((l,i)=>'<button aria-label="'+l+'" class="'+(state.photo===i?'on':'')+'" data-img="'+i+'"><img src="vista'+(i+1)+'.webp?r=16" alt=""></button>').join('');scale=1;dx=dy=0;setPhoto()
}
function mode(m){
 if(!ready&&m!=='gallery'){toast('Este dispositivo não iniciou o 3D. Use o manual e as perspectivas.');return}
 state.mode=m;resetState();pop();
 document.body.classList.remove('gallery','model','build');document.body.classList.add(m);
 $$('[data-mode]').forEach(b=>{b.classList.toggle('on',b.dataset.mode===m);b.setAttribute('aria-pressed',b.dataset.mode===m)});
 $('#guide').hidden=m!=='build';$('#gallery').hidden=m!=='gallery';$('h1').textContent='Cozinha em L';
 if(m==='gallery'){syncUI();showPhoto(state.photo)}else if(m==='build')step(state.step);else setView('all',true)
}
const frameEl=$('#frame');
frameEl.onpointerdown=e=>{frameEl.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);prevD=null};
frameEl.onpointermove=e=>{
 if(!pts.has(e.pointerId))return;
 let [x,y]=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size===1){dx+=e.clientX-x;dy+=e.clientY-y;setPhoto()}else{let [a,b]=pts.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(prevD)galleryZoom(d/prevD);prevD=d}
};
frameEl.onpointerup=frameEl.onpointercancel=e=>pts.delete(e.pointerId);
frameEl.onwheel=e=>{e.preventDefault();galleryZoom(e.deltaY<0?1.15:1/1.15)};
frameEl.ondblclick=()=>galleryZoom(scale>1?1/scale:2);
$('#docs').onclick=e=>{
 e.preventDefault();
 $('#modal section').innerHTML='<div class="mini">011 &nbsp; / &nbsp; SMART CITY SALTO &nbsp; / &nbsp; M14 · R16</div><h2>Cadernos em PDF</h2><a class="outlined" target="_blank" rel="noopener" href="manual-r16.pdf">'+icon('Images')+'Apresentação · 24 páginas</a><a class="outlined" target="_blank" rel="noopener" href="tecnico-r16.pdf">'+icon('Ruler')+'Montagem · 13 pranchas</a><p>Veja o resumo das chapas na página 7 da apresentação. Para conferir cotas e ferragens, abra o caderno técnico de montagem.</p>';
 $('#modal').showModal()
};
$('#help').onclick=()=>{
 $('#modal section').innerHTML='<div class="mini">M14 · R16</div><h2>Explore a cozinha</h2><h3>Navegação</h3><p>Arraste com um dedo para girar. Use a pinça para ampliar e dois dedos para deslocar. No computador, use a roda e arraste com o botão direito para deslocar.</p><h3>Portas e peças</h3><p>Toque numa porta ou gaveta para abrir. Ative a identificação em Camadas ou toque na estrutura para ver as peças. Isole um módulo e use Explodir para separar os painéis.</p><h3>Montagem</h3><p>Confira as oito etapas e marque os itens no próprio navegador. O modelo exibe 166 peças montadas e quatro vistas brutas separadas no plano de corte. As caixas têm MDF de 15 mm e fundos pregados de 6 mm. Os giros das dobradiças e o afastamento entre peças são ilustrativos.</p><div class="callout">Revisão para conferência. Verifique os vãos na obra, a ventilação, as ferragens e as fixações antes de fabricar.</div>';
 $('#modal').showModal()
};
$('#modal .close').onclick=()=>$('#modal').close();
$('#cam').onclick=()=>pop('cameraMenu');
document.addEventListener('click',e=>{
 let b=e.target.closest('button'),d=b?.dataset||{};
 if(!e.target.closest('#views,#layerMenu,[data-action=layers]'))pop();
 if(d.mode)mode(d.mode);
 else if(d.action)actions(d.action);
 else if(d.view){pop();setView(d.view)}
 else if(d.layer){let k=d.layer;if(k==='tags'){state.tags=!state.tags;state.measure=false}
 else{if(state.hidden.has(k))state.hidden.delete(k);else state.hidden.add(k);
 if(k==='hardware'&&!state.hidden.has(k)){state.explode=state.inside=false;motions.forEach(m=>m.on=m.type==='door');toast('Retas em cobre · curvas em verde')}}
 update()}
 else if(d.step!==undefined)step(+d.step);
 else if(d.isolate)isolate(d.isolate);
 else if(d.slide)showPhoto(state.photo+Number(d.slide));
 else if(d.img!==undefined)showPhoto(+d.img)
});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){document.body.classList.remove('full');$('[data-action=full]').innerHTML=icon('Maximize')}});
document.addEventListener('keydown',e=>{
 if($('#modal').open)return;
 if(e.key==='Escape'){pop();$('#details').hidden=true;if(document.body.classList.contains('full'))actions('full');else if(state.solo)isolate(null)}
 if(e.key==='+'||e.key==='=')actions('zoom');if(e.key==='-')actions('out');
 if(state.mode==='gallery'&&['ArrowLeft','ArrowRight'].includes(e.key))showPhoto(state.photo+(e.key==='ArrowLeft'?-1:1))
});
function route(){
 let [rootPage,section]=location.hash.slice(1).split('-');
 if(rootPage==='montagem'){state.step=clamp((parseInt(section)||1)-1,0,7);mode('build')}
 else if(rootPage==='imagens'){state.photo=clamp((parseInt(section)||1)-1,0,labels.length-1);mode('gallery')}
 else{mode('model');if(rootPage==='aberta')actions('doors');if(rootPage==='nichos')setView('shelves',true)}
}
window.addEventListener('hashchange',route);
try{init();route()}catch(e){console.error(e);ready=false;mode('gallery');toast('3D indisponível aqui. Perspectivas e manual disponíveis.')}
