// Private inventory. Only the login screen and the generic loader live on Pages.
// /project-file independently verifies the session and internal identity on every request.
const ROOT='https://apresentacoes.agoracons.com.br/caixa-faz-tudo/';
const API='https://agora-apresentacoes.vercel.app/api/';
const SRC='1CoAjgM3XZfZZfW3OpiuOL6m3Pev1ifim';
const TEMPLATE='edc61d261b91c579d59b9ff3ea312925aa6764fa7205e78f131ccecbc4e6ed45';
const PK='pk_live_Y2xlcmsuYXByZXNlbnRhY29lcy5hZ29yYWNvbnMuY29tLmJyJA';
const $=s=>document.getElementById(s);
const utf=new TextEncoder();
let clerk, opened, mounted=false, opening=false, timer, request, saves=Promise.resolve(), writes=0;
const session=()=>clerk?.session?.id||'';
function alerts(msg,buttons=[]){
  $('notice').textContent=msg;
  $('actions').replaceChildren(...buttons.map(([label,run])=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;return b;
  }));
}
function lock(){
  clearInterval(timer); request?.abort(); request=null;
  if(opened?.frame)opened.frame.remove();
  opened=null;delete window.caixa;
  $('gate').hidden=false;
}
function fail(msg){
  lock();
  if(mounted){clerk.unmountSignIn($('entry'));mounted=false}
  const retry=['Tentar novamente',()=>location.reload()];
  alerts(msg,session()?[['Trocar de conta',exit],retry]:[retry]);
}
async function exit(){
  lock();alerts('Encerrando a sessão…');
  await saves;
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
const still=ctx=>opened===ctx && session()===ctx.sid && clerk.user?.id===ctx.user;
async function get(ctx,path){
  const token=await clerk.session?.getToken();
  if(!token||!still(ctx))throw Error('session');
  const ctrl=new AbortController();request=ctrl;
  const t=setTimeout(()=>ctrl.abort(),35000);
  try{
    const resp=await fetch(API+path,{credentials:'omit',cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token},signal:ctrl.signal});
    if(!still(ctx)||resp.status===401)throw Error('session');
    if(resp.status===403)throw Error('refused');
    if(!resp.ok)throw Error('unavailable');
    return await resp.text();
  }finally{clearTimeout(t);if(request===ctrl)request=null}
}
async function validate(ctx){
  if(JSON.parse(await get(ctx,'access')).allowed!==true)throw Error('refused');
}
function onError(ctx,e){
  if(opened!==ctx)return;
  if(e.message==='refused')return fail('Esta conta não tem acesso à Caixa do Faz Tudo. Entre com a conta da equipe Ágora.');
  if(e.message==='session')return fail('A sessão expirou. Entre de novo para abrir a caixa.');
  if(e.message==='file')return fail('A versão do arquivo mudou. A abertura foi interrompida para proteger a lista.');
  if(e.message==='storage')return fail('Não foi possível ler a conferência salva neste navegador. A cópia local foi preservada.');
  fail('Não foi possível abrir a caixa. Verifique sua conexão e tente novamente.');
}
// Device-only changes, isolated per user. Keep the key non-extractable, never serialize
// a Clerk token or put an inventory in plaintext in localStorage or a service worker.
function database(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('faz-tudo-device-v1',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('profiles');
    r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>reject(Error('storage'));
  });
}
async function transaction(user,write){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('profiles',write?'readwrite':'readonly');
    const tab=tx.objectStore('profiles'),r=tab.get(user);
    let result;
    r.onsuccess=()=>{
      result=r.result;
      if(write){
        if((result?.version||0)!==write.version-1){tx.abort();return}
        tab.put(write,user);
      }
    };
    tx.oncomplete=()=>{db.close();resolve(result)};
    tx.onabort=()=>{db.close();reject(Error('storage'))};
  });
}
async function readLocal(ctx){
  try{
    const record=await transaction(ctx.user);
    if(!record)return null;
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:utf.encode(ctx.user)},record.key,record.data);
    const val=JSON.parse(new TextDecoder().decode(data));
    if(!Array.isArray(val.items)||!val.weeks||!Number.isFinite(val.time))throw Error();
    ctx.version=record.version;ctx.key=record.key;return val;
  }catch{throw Error('storage')}
}
function save(ctx,value){
  if(!still(ctx))return;
  const msg=ctx.frame.contentDocument.getElementById('save');
  msg.textContent='Salvando neste navegador…';writes++;
  saves=saves.then(async()=>{
    const iv=crypto.getRandomValues(new Uint8Array(12));
    ctx.key??=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(ctx.user)},ctx.key,utf.encode(value));
    await transaction(ctx.user,{version:ctx.version+1,key:ctx.key,iv,data});
    ctx.version++;
    if(still(ctx))msg.textContent='Salvo neste navegador · Somente nesta conta';
  }).catch(()=>{
    if(!still(ctx))return;
    msg.textContent='Cópia local desatualizada';
    ctx.frame.contentWindow.toast('Não foi possível gravar. Use Salvar cópia antes de sair e recarregue a página.');
  }).finally(()=>{writes--});
}
addEventListener('beforeunload',e=>{if(writes){e.preventDefault();e.returnValue=''}});
function serialize(state){return JSON.stringify(state).replaceAll('<','\\u003c')}
async function prepare(raw,ctx){
  // Pin all executable markup. A changed JSON inventory is allowed, never new code.
  const src=raw.replace(/\r\n/g,'\n');
  const marker='<script type="application/json" id="seed">';
  const i=src.indexOf(marker),j=src.indexOf('</script>',i);
  if(i<0||j<i||src.length>5000000)throw Error('file');
  const left=src.slice(0,i+marker.length),right=src.slice(j);
  const digest=await crypto.subtle.digest('SHA-256',utf.encode(left+'@@SEED@@'+right));
  if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==TEMPLATE)throw Error('file');
  const data=JSON.parse(src.slice(left.length,j));
  if(!Array.isArray(data.items)||!data.weeks||!Number.isFinite(data.time))throw Error('file');
  const saved=await readLocal(ctx);
  if(!still(ctx))return;
  const start=saved&&saved.time>data.time?saved:data;
  const doc=document.createElement('iframe');
  ctx.frame=doc;
  doc.title='Caixa do Faz Tudo';doc.allow='clipboard-write';
  doc.referrerPolicy='no-referrer';
  const script=right.replace('localStorage.getItem(key)','null')
    .replace("localStorage.setItem(key,JSON.stringify(state));$('save').textContent='Salvo neste navegador';canStore=true","parent.caixa.save(JSON.stringify(state));canStore=true")
    .replace("'Alterações salvas.'","'Item atualizado.'")
    .replace('function backup(){','function backup(){parent.caixa.download(JSON.stringify(state));return;')
    .replace('As alterações ficam neste navegador, neste caminho.','As alterações ficam nesta conta e neste navegador. A outra conta não recebe suas mudanças. A cópia HTML baixada abre sem login.');
  window.caixa={
    save:value=>{if(still(ctx))save(ctx,value)},
    download:value=>{
      if(!still(ctx)||!confirm('A cópia HTML abre sem login e inclui as quantidades e o histórico. Salvar neste dispositivo?'))return;
      const file=new Blob([left,serialize(JSON.parse(value)),right],{type:'text/html;charset=utf-8'});
      const link=document.createElement('a');link.href=URL.createObjectURL(file);
      link.download='FazTudo-'+Date.now()+'.html';document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),15000);
    }
  };
  doc.addEventListener('load',()=>{
    if(!still(ctx))return;
    const d=doc.contentDocument;
    if(!d.getElementById('list')?.children.length){fail('Não foi possível carregar os itens da caixa.');return}
    const b=d.createElement('button');
    b.type='button';b.className='plain';b.setAttribute('aria-label','Sair da conta Ágora');b.title='Sair da conta Ágora';
    b.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5"/></svg><span>Sair</span>';
    b.onclick=exit;d.querySelector('.tools').append(b);
    const style=d.createElement('style');
    style.textContent='@media screen and (max-width:465px){.tools{gap:1px}.tools .plain,.tools #backup{width:34px;min-width:32px;padding:4px}.brand{gap:4px;font-size:22px}.brand svg{width:26px}}@media screen and (max-width:374px){.brand>span{display:none}.tools .plain,.tools #backup{width:36px}}';
    d.head.append(style);
    d.getElementById('save').textContent=saved?'Salvo neste navegador · Somente nesta conta':'Base do Drive · Alterações locais por conta';
    $('gate').hidden=true;doc.hidden=false;
  },{once:true});
  doc.hidden=true;doc.srcdoc=left+serialize(start)+script;document.body.append(doc);
}
async function open(){
  if(opened||opening)return;
  if(!session()||!clerk.user){
    if(!mounted){
      alerts('');
      mounted=true;
      clerk.mountSignIn($('entry'),{routing:'hash',forceRedirectUrl:ROOT,appearance:{
        variables:{colorPrimary:'#202124',colorBackground:'#ffffff',colorText:'#18191b',borderRadius:'12px',fontFamily:'Inter,Arial,sans-serif'},
        elements:{rootBox:{width:'100%'},cardBox:{width:'100%',maxWidth:'100%',boxShadow:'0 4px 20px #191a1c0a',border:'1px solid #e6e6e6'},card:{padding:'25px 20px'},formButtonPrimary:{background:'#ff9500',color:'#161719',fontWeight:'700',boxShadow:'none',border:'none'},footerAction:{display:'none'}}
      }});
    }
    return;
  }
  opening=true;
  if(mounted){clerk.unmountSignIn($('entry'));mounted=false}
  const ctx={sid:session(),user:clerk.user.id,version:0};
  opened=ctx;alerts('Conferindo o acesso da sua conta…');
  try{
    await validate(ctx);
    if(!still(ctx))return;
    alerts('Abrindo a caixa da equipe…');
    const raw=await get(ctx,'project-file?id='+encodeURIComponent(SRC));
    if(!still(ctx))return;
    await prepare(raw,ctx);
    if(still(ctx))timer=setInterval(review,60000);
  }catch(e){onError(ctx,e)}
  finally{opening=false}
}
async function review(){
  const ctx=opened;
  if(!ctx?.frame||request||document.hidden)return;
  if(!still(ctx)){lock();location.reload();return}
  try{await validate(ctx);if(still(ctx))ctx.frame.hidden=false}catch(e){onError(ctx,e)}
}
window.addEventListener('pagehide',lock);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('visibilitychange',()=>{
  if(!opened?.frame)return;
  if(document.hidden){opened.hiddenSince=Date.now();return}
  if(Date.now()-(opened.hiddenSince||0)>60000){opened.frame.hidden=true;void review()}
});
(async()=>{
  if(window.top!==window.self||location.origin!==new URL(ROOT).origin){alerts('Abra a Caixa do Faz Tudo pelo endereço oficial da Ágora.');return}
  await sdk('https://cdn.jsdelivr.net/npm/@clerk/ui@1/dist/ui.browser.js');
  await sdk('https://cdn.jsdelivr.net/npm/@clerk/clerk-js@6/dist/clerk.browser.js',{'data-clerk-publishable-key':PK});
  clerk=window.Clerk;
  await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},signInForceRedirectUrl:ROOT,localization:{
    locale:'pt-BR',formButtonPrimary:'Continuar',formFieldLabel__username:'Usuário',formFieldInputPlaceholder__username:'Seu usuário da Ágora',formFieldLabel__password:'Senha',backButton:'Voltar',
    signIn:{start:{title:'Entrar',subtitle:'Use o mesmo login do Sistema Ágora.'},password:{title:'Digite sua senha',subtitle:'Use sua conta da Ágora.'}}
  }});
  clerk.addListener(()=>{
    if(opened&&!still(opened)){lock();location.reload();return}
    if(mounted&&session())void open();
  });
  await open();
})().catch(()=>fail('Não foi possível carregar o login. Verifique sua conexão e tente novamente.'));
