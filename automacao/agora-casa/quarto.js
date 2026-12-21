// O relé da cama já existe na instalação. A lâmpada de teto tem uma saída própria.
export function bindBedroom(button,request,toast){
 const status=button.querySelector('small');
 let last=0,online=false,loading=false,changing=false,wanted=null,generation=0;
 const valid=stamp=>button.isConnected&&online&&stamp===generation;
 function show(text,on,blocked=true){
  button.setAttribute('aria-pressed',String(on));
  button.disabled=blocked;status.textContent=text;
 }
 async function read(force=false){
  if(!button.isConnected||!online||loading||changing||(!force&&(document.hidden||Date.now()-last<300000)))return;
  loading=true;const stamp=generation;
  try{
   const {lamp}=await request(null,null,'quarto');
   if(!valid(stamp))return;
   if(!['on','off'].includes(lamp))throw Error('estado');
   const on=lamp==='on';
   show(on?'Ligada':'Desligada',on,false);
   if(wanted!==null)toast(on===wanted?'Luz do quarto '+(on?'ligada':'desligada')+'.':'A mudança ainda não foi confirmada.');
   wanted=null;last=Date.now();
  }catch(err){
   if(valid(stamp)){last=Date.now()-240000;show('Sem leitura',false);wanted=null}
  }finally{loading=false}
 }
 button.addEventListener('click',async()=>{
  if(!online||button.disabled||changing||loading)return;
  const stamp=generation,wasOn=button.getAttribute('aria-pressed')==='true';
  changing=true;show(wasOn?'Desligando…':'Ligando…',wasOn);
  try{
   const result=await request({entity_id:'light.quarto_teto',service:wasOn?'light.turn_off':'light.turn_on'});
   if(!valid(stamp))return;
   if(result.accepted!==true)throw Error('confirmação');
   wanted=!wasOn;await new Promise(resolve=>setTimeout(resolve,1450));
  }catch{
   if(valid(stamp))toast('Envio não confirmado. Confira o estado da luz.');
  }finally{
   changing=false;if(valid(stamp))read(true);
  }
 });
 return (available,force=false)=>{
  if(!available){
   online=false;last=0;wanted=null;generation++;show('Indisponível',false);return;
  }
  if(!online){online=true;show('Consultando…',false)}
  read(force);
 };
}
