// Controle Samsung do painel original, separado da sessão do Home Assistant.
export const DEVICES = [
    { id: 'switch.iluminacao_switch_3', label: 'Sala', icon: 'sofa', group: 'light' },
    { id: 'switch.iluminacao_switch_2', label: 'Cozinha', icon: 'kitchen', group: 'light' },
    { id: 'switch.iluminacao_switch_1', label: 'Corredor', icon: 'door', group: 'light' },
    { id: 'switch.cama_socket_1', label: 'Cama', icon: 'bed', group: 'light' },
    { id: 'switch.lampada_externa_switch_1', label: 'Videiras', icon: 'grape', group: 'other' },
    { id: 'switch.psw_2ch_cb2s_switch_1', label: 'CDL-AC20-1', icon: 'building', group: 'other' },
    { id: 'switch.psw_2ch_cb2s_switch_2', label: 'CDL-AC20-2', icon: 'building', group: 'other' },
  ];

export class Remote {
  constructor(root,send,notify){
    this.shadowRoot=root;
    this._notify=notify;
    this._hass={states:{},callService:(domain,service,data)=>send({...data,service:domain+'.'+service})};
    root.querySelector('[data-tv-host]').innerHTML=this._tvMarkup();
    const panel=root.querySelector('.tv-full');
    panel.hidden=false;
    panel.querySelector('.tv-buttons').classList.add('apps');
    root.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if (!b || b.disabled)return;
      if(b.dataset.tvService || b.dataset.tvKey || b.dataset.tvApp)this._tvAction(b);
      if(b.dataset.entity==='media_player.tv'){
        const state=this._hass.states['media_player.tv']?.state;
        this._tvCall('media_player',['off','standby'].includes(state)?'turn_on':'turn_off',{});
      }
    });
    this.shadowRoot.addEventListener('change',e=>{if(e.target.matches('[data-tv-source]'))this._tvCall('media_player','select_source',{source:e.target.value});if(e.target.matches('[data-tv-volume]'))this._tvCall('media_player','volume_set',{volume_level:Number(e.target.value)/100});if(e.target.matches('[data-tv-picture-mode]'))this._tvMode('picture_mode',e.target.value);if(e.target.matches('[data-tv-sound-mode]'))this._tvMode('sound_mode',e.target.value);});
  }
  update(states){
    this._hass.states=states;
    this._updateTV();
    const tv=states['media_player.tv'];
    const power=this.shadowRoot.querySelector('[data-entity]');
    power.setAttribute('aria-label',power.title);
    this.shadowRoot.querySelector('[data-tv-state]').textContent=!tv||['unavailable','unknown'].includes(tv.state)?'Indisponível':['standby','off'].includes(tv.state)?'Desligada':'Ligada';
  }
    _tvMarkup(){
      const action=(name,service,feature)=>`<button type="button" data-tv-service="${service}" data-feature="${feature}" disabled>${name}</button>`;
      const key=(name,value)=>`<button type="button" data-tv-key="${value}" disabled>${name}</button>`;
      const app=(name,value)=>`<button type="button" data-tv-app="${value}" disabled>${name}</button>`;
      return `<div class="tv-full" hidden><div class="tv-connection" role="status"></div><div class="tv-remote-grid"><div class="tv-group"><h3>Aplicativos</h3><div class="tv-buttons">${app('YouTube','youtube')}${app('Netflix','netflix')}${app('Prime Video','prime_video')}${app('Disney+','disney_plus')}</div><h3>Energia e som</h3><div class="tv-buttons">${action('Ligar','turn_on',128)}${action('Desligar','turn_off',256)}${action('Mudo','volume_mute',8)}${action('Volume −','volume_down',1024)}${action('Volume +','volume_up',1024)}${key('Fonte','SOURCE')}</div><label>Volume<input class="tv-input" type="range" min="0" max="100" data-tv-volume aria-label="Volume da TV" disabled></label><label>Modo de imagem<select class="tv-input" data-tv-picture-mode aria-label="Modo de imagem" disabled><option value="">Indisponível</option></select></label><label>Modo de som<select class="tv-input" data-tv-sound-mode aria-label="Modo de som" disabled><option value="">Indisponível</option></select></label></div><div class="tv-group"><h3>Navegação</h3><div class="tv-buttons">${key('Menu','MENU')}${key('↑','UP')}${key('Início','HOME')}${key('←','LEFT')}${key('OK','ENTER')}${key('→','RIGHT')}${key('Voltar','RETURN')}${key('↓','DOWN')}${key('Sair','EXIT')}${key('Guia','GUIDE')}</div><h3 style="margin-top:18px">Reprodução</h3><div class="tv-buttons">${action('Reproduzir','media_play',16384)}${action('Pausar','media_pause',1)}${action('Parar','media_stop',4096)}${action('Retroceder','media_previous_track',16)}${action('Avançar','media_next_track',32)}</div></div><div class="tv-group"><h3>Canais</h3><p class="tv-connection" data-tv-channel></p><div class="tv-buttons">${key('Canal −','CHDOWN')}${key('Canal +','CHUP')}${[1,2,3,4,5,6,7,8,9].map(n=>key(n,String(n))).join('')}${key('0','0')}</div></div></div></div>`;
    }
    _tvAction(button){
      if(button.dataset.tvKey){this._tvKey(button.dataset.tvKey);return;}
      if(button.dataset.tvApp){this._tvApp(button.dataset.tvApp);return;}
      const service=button.dataset.tvService;
      this._tvCall('media_player',service,service==='volume_mute'?{is_volume_muted:!this._hass.states['media_player.tv']?.attributes.is_volume_muted}:{});
    }
    _tvKey(value){this._tvCommand('key',value);}
    _tvApp(value){this._tvCommand('app',value);}
    _tvMode(command,value){this._tvCommand(command,value);}
    _tvCommand(command,value){
      const controls=this._hass?.states?.['sensor.agora_tv_controls'],tv=this._hass?.states?.['media_player.tv'];
      const attrs=controls?.attributes||{},ready=attrs.ready===true||attrs.ready==='true',on=!!tv&&!['unknown','unavailable','off','standby'].includes(tv.state);
      const supported=command==='app'?Array.isArray(attrs.apps)&&attrs.apps.includes(value):command==='key'?Array.isArray(attrs.keys)&&attrs.keys.includes(value):Array.isArray(attrs[`${command}s`])&&attrs[`${command}s`].some(mode=>mode?.id===value);
      if(!ready||!on||!supported){this._notify('Controle da TV indisponível: função não anunciada ou TV desligada.');return;}
      this._notify('Enviando…');
      this._hass.callService('agora_tv','command',{entity_id:'media_player.tv',command,value}).then(()=>this._notify('Comando enviado.')).catch(()=>this._notify('Não foi possível enviar o comando à TV.'));
    }
    _tvCall(domain,service,data){
      const allowed={media_player:['turn_on','turn_off','volume_mute','volume_up','volume_down','volume_set','select_source','media_play','media_pause','media_stop','media_previous_track','media_next_track']};
      if(!this._hass||!allowed[domain]?.includes(service))return;
      const id='media_player.tv';
      this._notify('Enviando comando à TV…');
      this._hass.callService(domain,service,{entity_id:id,...data}).then(()=>this._notify('Comando enviado à integração da TV.')).catch(()=>this._notify('A TV não respondeu. Verifique a conexão da integração.'));
    }
    _updateTV(){
      const tv=this._hass.states['media_player.tv'],controls=this._hass.states['sensor.agora_tv_controls'],attrs=controls?.attributes||{},ok=!!tv&&!['unknown','unavailable'].includes(tv.state),on=ok&&!['off','standby'].includes(tv.state),f=Number(tv?.attributes.supported_features||0),ready=attrs.ready===true||attrs.ready==='true',apps=Array.isArray(attrs.apps)?attrs.apps:[],keys=Array.isArray(attrs.keys)?attrs.keys:[];
      const power=this.shadowRoot.querySelector('[data-entity="media_player.tv"]');
      power.disabled=!ok||!(f&(on?256:128));power.title=power.disabled?'A integração não oferece esta ação no estado atual':on?'Desligar TV':'Ligar TV';
      this.shadowRoot.querySelectorAll('[data-tv-service]').forEach(b=>{b.disabled=!ok||!(f&Number(b.dataset.feature))||(b.dataset.tvService!=='turn_on'&&!on);});
      this.shadowRoot.querySelectorAll('[data-tv-key]').forEach(b=>b.disabled=!ready||!on||!keys.includes(b.dataset.tvKey));
      this.shadowRoot.querySelectorAll('[data-tv-app]').forEach(b=>b.disabled=!ready||!on||!apps.includes(b.dataset.tvApp));
      const channel = this._hass.states['sensor.tv_tv_channel']?.state;
      const channelName = this._hass.states['sensor.tv_tv_channel_name']?.state;
      const channelText = [channel, channelName].filter(x=>x&&!['unavailable','unknown'].includes(x)&&!x.startsWith('com.')).join(' · ');
      this.shadowRoot.querySelector('[data-tv-channel]').textContent = channelText || 'TV e aplicativos';
      const volume=this.shadowRoot.querySelector('[data-tv-volume]');volume.disabled=!on||!(f&4);if(this.shadowRoot.activeElement!==volume)volume.value=Math.round(Number(tv?.attributes.volume_level||0)*100);
      const select=this.shadowRoot.querySelector('[data-tv-source]'),sources=tv?.attributes.source_list||[];
      if(select && select.dataset.sources!==JSON.stringify(sources)){select.replaceChildren();for(const source of sources){const o=document.createElement('option');o.value=source;o.textContent=source;select.append(o);}if(!sources.length){const o=document.createElement('option');o.value='';o.textContent='Sem fontes disponíveis';select.append(o);}select.dataset.sources=JSON.stringify(sources);}
      if(select){select.disabled=!on||!(f&2048)||!sources.length;if(tv?.attributes.source)select.value=tv.attributes.source;}
      const updateMode=(selector,items,current)=>{const node=this.shadowRoot.querySelector(selector),list=Array.isArray(items)?items:[],signature=JSON.stringify(list);if(node.dataset.modes!==signature){node.replaceChildren();if(!list.length){const o=document.createElement('option');o.value='';o.textContent='Indisponível';node.append(o);}else list.forEach(mode=>{const o=document.createElement('option');o.value=mode.id;o.textContent=mode.name;node.append(o);});node.dataset.modes=signature;}node.disabled=!on||!ready||!list.length;const selected=list.find(mode=>mode.id===current||mode.name===current)?.id||'';node.value=selected;};
      updateMode('[data-tv-picture-mode]',attrs.picture_modes,attrs.picture_mode);updateMode('[data-tv-sound-mode]',attrs.sound_modes,attrs.sound_mode);
      this.shadowRoot.querySelector('.tv-connection').textContent=!ok?'TV indisponível. Os controles ficam desabilitados enquanto a TV estiver offline.':!on?'TV desligada. Ligue a TV para usar aplicativos, navegação e canais.':!ready?'Controle indisponível no momento.':'Conectada pela Samsung · Controle pela nuvem';
    }

}