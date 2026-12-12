window.GALPAO_CONFIG = {
  "api": "https://project-pyfyj.vercel.app/api/ha-galpao",
  "mediaSessionApi": "https://ha.agoracons.com.br/galpao-media/017/session",
  "mediaStream": "https://ha.agoracons.com.br/galpao-media/017/live.m3u8",
  "clerkPublishableKey": "pk_live_Y2xlcmsuYXByZXNlbnRhY29lcy5hZ29yYWNvbnMuY29tLmJyJA",
  "lights": [
    "switch.galpao_switch_1",
    "switch.wifi_breaker_2_switch_1"
  ],
  "gate": {
    "0": "scene.pausar_portao",
    "1": "scene.abrir_portao",
    "-1": "scene.fechar_portao"
  }
};
