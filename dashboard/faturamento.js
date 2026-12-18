const money = n => n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const pct = n => (100*n).toLocaleString('pt-BR',{maximumFractionDigits:4})+'%'
const bands = [[180000,.04,0],[360000,.073,5940],[720000,.095,13860],[1800000,.107,22500],[3600000,.143,87300]]
export function billing(el){
 const now=new Date()
 const field=(key,label)=>'<label>'+label+'<input id="ft-'+key+'" inputmode="decimal" placeholder="0,00" autocomplete="off"></label>'
 el.innerHTML=`<h1 class="module-title">Faturamento</h1><section class="ft">
 <p class="module-intro">Ágora Comércio de Materiais · Simulação privada. O regime atual aguarda confirmação contábil.</p>
 <div class="panel"><div class="ft-head"><h2>Vendas do mês</h2><button type="button" id="ft-reset">Limpar</button></div>
 <div class="ft-grid"><label>Competência<input id="ft-date" type="month"></label>${field('sales','Vendas válidas (R$)')}${field('adj','Deduções confirmadas (R$)')}</div>
 <details><summary>Conferir XMLs de saída no dispositivo</summary>
 <p>Selecione juntos os XMLs processados de NF-e e eventos de cancelamento. Confira a prévia antes de usar. O total das notas pode incluir frete e impostos. Confira também devoluções, remessas e cancelamentos ausentes.</p>
 <div class="ft-grid"><label>CNPJ emitente<input id="ft-id" inputmode="numeric" autocomplete="off"></label><label>Arquivos XML<input type="file" multiple accept=".xml" id="ft-files"></label></div>
 <p role="status" id="ft-report"></p><button id="ft-use" hidden>Usar prévia em vendas</button></details>
 <p>Os dados ficam nesta tela e são descartados ao sair ou atualizar. Sem sincronização com o emissor.</p></div>
 <div class="panel"><h2>Projeção de impostos</h2>
 <div class="ft-grid"><label>Método<select id="ft-mode"><option value="">Selecione para simular</option><option value="sn">Simples · comércio 2026</option><option value="manual">Taxa efetiva informada</option></select></label>
 <div id="ft-param" hidden></div>${field('bill','Guia apurada pelo contador (R$)')}</div>
 <p id="ft-note"></p>
 <div class="ft-grid" aria-live="polite">${['Receita após deduções','Imposto estimado','Receita após imposto'].map((l,i)=>'<article>'+l+'<strong id="ft-k'+i+'">—</strong></article>').join('')}</div>
 <p id="ft-check"></p></div>
 <div class="panel"><h2>Preço de venda</h2><div class="ft-grid">${field('cost','Custo unitário total (R$)')}${field('margin','Margem sobre a venda (%)')}${field('fee','Outras despesas sobre a venda (%)')}</div><p id="ft-price"></p></div>
 <details class="panel"><summary>Critérios e fontes oficiais</summary><p>A hipótese do Simples usa o Anexo I para revenda comum em 2026, após 12 meses completos, sem ST, monofásicos, serviços, benefícios ou ICMS fora do DAS. RBT12 é a receita bruta da empresa nos 12 meses anteriores. A taxa manual é uma hipótese de orçamento. A apuração fiscal deve ser conferida com a contabilidade.</p>
 <a href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm" target="_blank" rel="noreferrer">LC 123 · Anexo I</a> · <a href="https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional" target="_blank" rel="noreferrer">Receita Federal · CBS e IBS</a></details></section>`
 const q=k=>el.querySelector('#ft-'+k),put=(k,s)=>q(k).textContent=s
 const num=k=>{let v=q(k).value.trim();return /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(v)?Number(v.replaceAll('.','').replace(',','.')):NaN}
 const opt=k=>q(k).value.trim()?num(k):0
 q('date').value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')
 function update(){
  let s=num('sales')-opt('adj'),rate=NaN,mode=q('mode').value,n='Selecione um método. Use vírgula para centavos.'
  if(mode==='sn'){
   const r=num('rate'),i=bands.findIndex(b=>r<=b[0])
   n='Informe a RBT12 acima de zero até R$ 3,6 milhões para uma competência de 2026. Apenas revenda comum, sem regimes especiais.'
   if(i>=0&&r>0&&q('date').value.startsWith('2026-')){
    const [,a,b]=bands[i];rate=(r*a-b)/r;n='Anexo I · Faixa '+(i+1)+' · ('+money(r)+' × '+pct(a)+' − '+money(b)+') ÷ '+money(r)+' = '+pct(rate)+'. Apenas revenda comum.'
   }
  }else if(mode==='manual'){rate=num('rate')/100;if(!(rate<1))rate=NaN;n=isFinite(rate)?'Hipótese de carga efetiva de '+pct(rate)+'. Não calcula créditos ou débitos por tributo.':'Informe uma taxa de 0 até menos de 100%.'}
  if(!(s>=0)||!q('date').value){s=NaN;n+=' Confira a competência, as vendas e as deduções.'}
  put('note',n)
  const tax=Math.round(s*rate*100)/100
  ;[s,tax,s-tax].forEach((v,i)=>put('k'+i,isFinite(v)?money(v):'—'))
  const gap=num('bill')-tax
  put('check',isFinite(gap)?'Guia menos estimativa · '+money(gap):'A guia informada servirá para comparar a estimativa. O saldo exibido ainda não desconta custos.')
  let d=1-rate-(opt('fee')+num('margin'))/100,price=num('cost')/d
  put('price',d<=0?'Imposto, despesas e margem devem somar menos de 100%.':isFinite(price)?'Preço unitário sugerido · '+money(Math.ceil(price*100)/100):'Defina a taxa acima, o custo e a margem para simular.')
 }
 q('reset').onclick=()=>billing(el)
 q('mode').onchange=()=>{q('param').hidden=!q('mode').value;q('param').innerHTML=field('rate',q('mode').value==='sn'?'RBT12 (R$)':'Taxa efetiva (%)');update()}
 el.querySelector('.ft').oninput=e=>{if(e.target!==q('mode'))update()}
 let version=0
 function clear(){version++;q('use').hidden=true;put('report','');q('files').value=''}
 q('date').oninput=q('id').oninput=clear
 q('files').onchange=async()=>{
  const token=++version,cnpj=q('id').value.replace(/\D/g,''),month=q('date').value
  q('use').hidden=true
  if(cnpj.length!==14||!month){put('report','Informe competência e CNPJ com 14 dígitos antes de selecionar.');q('files').value='';return}
  const sales=new Map(),cancel=new Set();let ignored=0,dup=0,removed=0,total=0
  put('report','Lendo arquivos…')
  for(const f of Array.from(q('files').files)){
   try{
    if(f.size>5000000)throw Error()
    const xml=new DOMParser().parseFromString(await f.text(),'application/xml')
    if(version!==token||!el.contains(q('files')))return
    const val=path=>xml.querySelector(path)?.textContent.trim()||''
    const ev='retEvento infEvento '
    if(val(ev+'tpEvento')==='110111'&&['135','155'].includes(val(ev+'cStat'))){cancel.add(val(ev+'chNFe'));continue}
    const key=val('protNFe infProt chNFe'),v=val('ICMSTot vNF')
    if(!/^\d{44}$/.test(key)||xml.querySelector('infNFe')?.getAttribute('Id')!=='NFe'+key||!['100','150'].includes(val('protNFe infProt cStat'))||val('emit CNPJ')!==cnpj||val('ide tpAmb')!=='1'||val('ide tpNF')!=='1'||val('ide finNFe')!=='1'||val('ide mod')!=='55'||val('ide dhEmi').slice(0,7)!==month||!/^\d+\.\d{2}$/.test(v)||!Array.from(xml.querySelectorAll('det prod CFOP')).every(x=>/^(5101|5102|5403|5405|6101|6102|6403)$/.test(x.textContent))||!val('det prod CFOP'))throw Error()
    if(sales.has(key))dup++;sales.set(key,Math.round(Number(v)*100))
   }catch{ignored++}
  }
  sales.forEach((v,k)=>{if(cancel.has(k))removed++;else total+=v})
  put('report',`Prévia de ${sales.size-removed} vendas · ${money(total/100)}. Canceladas no lote · ${removed}. Repetidas · ${dup}. Fora dos critérios ou ilegíveis · ${ignored}. CFOP aceitos · 5101, 5102, 5403, 5405, 6101, 6102 e 6403. A classificação tributária exige revisão.`)
  q('use').hidden=!total;q('use').onclick=()=>{q('sales').value=(total/100).toFixed(2).replace('.',',');update()}
 }
 update()
}