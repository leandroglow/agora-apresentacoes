const ROOT='https://apresentacoes.agoracons.com.br/faz-tudo/';
const API='https://agora-apresentacoes.vercel.app/api/faz-tudo';
const PK='pk_live_Y2xlcmsuYXByZXNlbnRhY29lcy5hZ29yYWNvbnMuY29tLmJyJA';
const $=s=>document.getElementById(s);
let clerk,opened,mounted=false,opening=false;
let ready=false,loginError='',catalogFrame,loadingCatalog,template;
let maintenance=new URL(location.href).searchParams.get('manutencao')==='1';
const maintenanceURL=ROOT+'?manutencao=1';
const dest=()=>maintenance?maintenanceURL:ROOT;
const screenTitle=()=>{
  document.title=maintenance?'Manutenção por imóvel · Faz Tudo':'Faz Tudo · Ágora';
  $('purpose').hidden=!maintenance;
  $('gateLabel').textContent=maintenance?'MANUTENÇÃO · ÁGORA':'EQUIPE ÁGORA';
};
screenTitle();
const session=()=>clerk?.session?.id||'';
function layout(){
  if(!template)template=fetch('./painel.html?v=visitas29',{cache:'no-store',redirect:'error'})
    .then(r=>{if(!r.ok)throw Error('template');return r.text()})
    .catch(e=>{template=null;throw e});
  return template;
}
function showScreen(screen){
  $('historico').hidden=screen!=='history';
  $('loading').hidden=screen!=='loading';
  $('gate').hidden=screen!=='gate';
  if(catalogFrame)catalogFrame.hidden=screen!=='catalog';
  if(opened?.frame)opened.frame.hidden=screen!=='team';
}
function clearCatalog(){
  catalogFrame?.remove();catalogFrame=null;delete window.fazTudoCatalogo;
}
async function loadCatalog(){
  if(loadingCatalog||catalogFrame||opened?.active)return;
  loadingCatalog=true;
  $('retry').hidden=true;$('catalogStatus').textContent='Abrindo o inventário…';
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
  try{
    const [data,doc]=await Promise.all([
      fetch(API+'?view=catalogo',{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal})
        .then(r=>{if(!r.ok)throw Error('catalog');return r.json()}),layout()
    ]);
    if(opened?.active)return;
    if(!Array.isArray(data.items)||data.items.some(i=>!Object.hasOwn(i,'quantity')))throw Error('invalid');
    const f=document.createElement('iframe');
    f.hidden=true;f.title='Inventário Faz Tudo';f.referrerPolicy='no-referrer';
    catalogFrame=f;window.fazTudoCatalogo={frame:f,items:data.items,signIn};
    f.addEventListener('load',()=>{
      if(catalogFrame!==f)return;
      if(!f.contentDocument.body.classList.contains('catalog-ready')){
        clearCatalog();catalogError();return;
      }
      if(!maintenance&&$('gate').hidden&&!opened?.active)showScreen('catalog');
    },{once:true});
    f.srcdoc=doc;document.body.append(f);
  }catch{catalogError()}
  finally{clearTimeout(timer);loadingCatalog=false}
}
function catalogError(){
  $('catalogStatus').textContent='Não foi possível abrir o inventário. Verifique sua conexão.';
  $('retry').hidden=false;
}
function browse(){
  if(opened?.active)return;
  maintenance=false;screenTitle();history.replaceState(null,'',ROOT);
  if(mounted){clerk.unmountSignIn($('entry'));mounted=false}
  showScreen(catalogFrame?'catalog':'loading');void loadCatalog();
}
function signIn(){
  showScreen('gate');
  if(loginError){fail(loginError);return}
  if(!ready){alerts('Carregando o login…');return}
  void open().catch(()=>fail('Não foi possível abrir o login.'));
}
$('signin').onclick=signIn;$('back').onclick=browse;$('retry').onclick=()=>void loadCatalog();
function alerts(msg,buttons=[]){
  $('notice').textContent=msg;
  $('actions').replaceChildren(...buttons.map(([label,run])=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;return b;
  }));
}
function lock(){

  opened?.maintenance?.destroy();$('historico').replaceChildren();
  if(opened?.frame)opened.frame.remove();
  opened=null;delete window.fazTudo;
  showScreen('gate');
}
function fail(msg){
  lock();
  if(mounted){clerk.unmountSignIn($('entry'));mounted=false}
  const retry=['Tentar novamente',()=>location.reload()];
  alerts(msg,session()?[['Trocar de conta',exit],retry]:[retry]);
}
async function exit(){
  if((opened?.pending||opened?.dirty)&&!confirm('Há alterações sem confirmação. Sair sem salvar?'))return;
  lock();alerts('Encerrando a sessão…');

  try{await clerk.signOut({redirectUrl:ROOT})}
  catch{fail('Não foi possível sair. Verifique sua conexão e tente novamente.')}
}
function sdk(src,attrs={}){
  return new Promise((ok,no)=>{
    const script=document.createElement('script');script.crossOrigin='anonymous';script.src=src;
    for(const [key,value] of Object.entries(attrs))script.setAttribute(key,value);
    script.onload=ok;script.onerror=no;document.head.append(script);
  });
}
const current=c=>opened===c&&session()===c.id&&c.uid===clerk.user?.id;
async function read(c,changes=null,week=null){
  if(!current(c))throw Error('session');
  const token=await clerk.session.getToken();
  if(!token||!current(c))throw Error('session');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),65000);
  try{
    const res=await fetch(API,{method:changes?'PUT':'GET',cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal,
      headers:{Authorization:'Bearer '+token,...(changes?{'Content-Type':'application/json'}:{})},
      body:changes?JSON.stringify({changes,week}):undefined});
    if(!current(c)||res.status===401)throw Error('session');
    if(res.status===403)throw Error('refused');
    const data=await res.json().catch(()=>({}));
    if(!current(c))throw Error('session');
    if(!res.ok)throw Error(data.code||'connection');
    if(!Array.isArray(data.state?.items)||!data.state.weeks||!data.week||!Number.isInteger(data.revision))throw Error('invalid');
    return data;
  }finally{clearTimeout(timer)}
}
function issue(c,e){
  if(opened!==c)return;
  if(e.message==='refused')fail('Esta conta permite apenas consultar o inventário. Para editar, use a conta da equipe.');
  else if(e.message==='session')fail('A sessão expirou. Entre novamente.');
  else fail('Não foi possível carregar o Faz Tudo. Verifique sua conexão e tente novamente.');
}
async function maintenanceRequest(c,body,photo){
  if(!current(c))throw Error('session');
  const token=await clerk.session.getToken();
  if(!token||!current(c))throw Error('session');
  const url=API+'?view=manutencao'+(photo?'&photo='+encodeURIComponent(photo):'');
  const response=await fetch(url,{method:body?'PUT':'GET',credentials:'omit',redirect:'error',cache:'no-store',
    headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(80000)});
  if(!current(c)||response.status===401)throw Error('session');
  if(response.status===403)throw Error('refused');
  const data=await response.json().catch(()=>null);
  if(!current(c))throw Error('session');
  if(!response.ok)throw Error(data?.code||'connection');
  if(photo?!data?.data:(!Array.isArray(data?.properties)||!Array.isArray(data?.visits)||!Number.isSafeInteger(data?.revision)))throw Error('invalid');
  return data;
}
async function startMaintenance(c){
  if(!current(c))return;
  maintenance=true;screenTitle();history.replaceState(null,'',maintenanceURL);
  showScreen('history');
  $('historico').innerHTML='<p style="color:white;text-align:center;padding:16vh 12px">Abrindo histórico…</p>';
  try{
    const {mount}=await import('./historico.js?v=visitas29');
    if(!current(c))return;
    c.maintenance=mount($('historico'),{
      api:async(body,photo)=>{try{return await maintenanceRequest(c,body,photo)}
      catch(e){if(['session','refused'].includes(e.message))issue(c,e);throw e}},
      inventory:c.frame.contentWindow?.listForMaintenance?.()||c.items,
      name:clerk.user.fullName||clerk.user.username||'',
      dirty:v=>{if(current(c))c.dirty=v},
      exit,back:()=>{
        c.maintenance?.destroy();c.maintenance=null;c.dirty=false;maintenance=false;screenTitle();
        history.replaceState(null,'',ROOT);showScreen('team');window.scrollTo(0,0);
      }
    });
  }catch{if(current(c))fail('Não foi possível abrir o histórico. Recarregue a página para tentar novamente.')}
}
async function start(c){
  const [data,doc]=await Promise.all([read(c),layout()]);
  if(!current(c))return;
  const f=document.createElement('iframe');c.frame=f;f.hidden=true;
  f.allow='clipboard-write';f.referrerPolicy='no-referrer';f.title='Faz Tudo';
  c.items=data.state.items;
  window.fazTudo={
    maintenance:()=>startMaintenance(c),
    data,
    async request(changes,week){
      try{return await read(c,changes,week)}catch(e){
        if(['session','refused'].includes(e.message))issue(c,e);
        throw e;
      }
    },
    pending:v=>{if(current(c))c.pending=v},
    exit
  };
  f.addEventListener('load',()=>{
    if(!current(c))return;
    if(!f.contentDocument.body.classList.contains('team-ready'))return fail('Não foi possível mostrar a lista.');
    c.active=true;clearCatalog();if(maintenance)void startMaintenance(c);else showScreen('team');
  },{once:true});
  f.srcdoc=doc;document.body.append(f);
}
async function open(){
  if(opened||opening)return;
  if(!session()||!clerk.user){
    if(!mounted){
      alerts('');
      mounted=true;
      clerk.mountSignIn($('entry'),{routing:'hash',forceRedirectUrl:dest(),appearance:{
        variables:{colorPrimary:'#202124',colorBackground:'#ffffff',colorText:'#18191b',borderRadius:'12px',fontFamily:'Inter,Arial,sans-serif'},
        elements:{rootBox:{width:'100%'},cardBox:{width:'100%',maxWidth:'100%',boxShadow:'0 4px 20px #191a1c0a',border:'1px solid #e6e6e6'},card:{padding:'25px 20px'},formButtonPrimary:{background:'#ff9500',color:'#161719',fontWeight:'700',boxShadow:'none',border:'none'},footerAction:{display:'none'}}
      }});
    }
    return;
  }
  opening=true;
  if(mounted){clerk.unmountSignIn($('entry'));mounted=false}
  const c={id:session(),uid:clerk.user.id,pending:false};opened=c;
  alerts(maintenance?'Abrindo o histórico da equipe…':'Abrindo o inventário da equipe…');
  try{await start(c)}catch(e){
    if(!maintenance&&$('gate').hidden&&opened===c){opened=null;browse()}
    else issue(c,e);
  }finally{opening=false}
}
addEventListener('beforeunload',e=>{if(opened?.pending||opened?.dirty){e.preventDefault();e.returnValue=''}});
addEventListener('pagehide',lock);
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
(async()=>{
  if(window.top!==window.self||location.origin!==new URL(ROOT).origin){$('catalogStatus').textContent='Abra o Faz Tudo pelo endereço oficial da Ágora.';$('signin').hidden=true;return}
  if(maintenance)showScreen('gate');else void loadCatalog();
  await sdk('https://cdn.jsdelivr.net/npm/@clerk/ui@1/dist/ui.browser.js');
  await sdk('https://cdn.jsdelivr.net/npm/@clerk/clerk-js@6/dist/clerk.browser.js',{'data-clerk-publishable-key':PK});
  clerk=window.Clerk;
  await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},signInForceRedirectUrl:dest(),localization:{
    locale:'pt-BR',formButtonPrimary:'Continuar',formFieldLabel__username:'Usuário',formFieldInputPlaceholder__username:'Seu usuário da Ágora',formFieldLabel__password:'Senha',backButton:'Voltar',
    signIn:{start:{title:'Entrar',subtitle:'Use o mesmo login do Sistema Ágora.'},password:{title:'Digite sua senha',subtitle:'Use sua conta da Ágora.'}}
  }});
  ready=true;
  clerk.addListener(()=>{
    if(opened&&!current(opened)){lock();location.reload();return}
    if(mounted&&session())void open();
  });
  if(session()||!$('gate').hidden)await open();
})().catch(()=>{
  loginError='Não foi possível carregar o login. Verifique sua conexão e tente novamente.';
  if(!$('gate').hidden)fail(loginError);
});
