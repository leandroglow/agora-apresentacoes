'use strict';

(() => {
  const config = window.GALPAO_CONFIG;
  const hlsScript = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';
  let host, video, button, stopButton, status, hls, renewTimer, retryTimer, clerk, libraryLoad;
  let active = false, generation = 0, retries = 0;

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  function clearPlayer() {
    clearInterval(renewTimer); clearTimeout(retryTimer);
    renewTimer = retryTimer = undefined;
    if (video) { video.onerror = video.onloadedmetadata = video.onplaying = null; }
    if (hls) { hls.destroy(); hls = undefined; }
    if (video) { video.pause(); video.removeAttribute('src'); video.load(); video.hidden = true; }
  }

  function destroy(message = 'Vídeo parado.') {
    active = false; generation += 1; retries = 0; clearPlayer();
    if (button) { button.disabled = false; button.textContent = 'Ver ao vivo'; }
    if (stopButton) stopButton.hidden = true;
    if (status) status.textContent = message;
  }

  async function renew(current) {
    const token = await clerk?.session?.getToken();
    if (!token || current !== generation || !active) throw Error('Sessão do imóvel encerrada.');
    const response = await fetch(config.mediaSessionApi, {
      method: 'POST', credentials: 'include', cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw Error(response.status === 401 || response.status === 403
      ? 'Acesso à câmera não autorizado.' : 'Câmera temporariamente indisponível.');
  }

  function loadHls() {
    if (window.Hls) return Promise.resolve();
    if (libraryLoad) return libraryLoad;
    libraryLoad = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = hlsScript; script.crossOrigin = 'anonymous';
      script.onload = resolve; script.onerror = () => {
        libraryLoad = undefined;
        script.remove();
        reject(Error('Não foi possível carregar o reprodutor.'));
      };
      document.head.append(script);
    });
    return libraryLoad;
  }

  function retry(current, message) {
    if (!active || current !== generation) return;
    if (retryTimer) return;
    if (retries < 4) {
      retries += 1; status.textContent = `Aguardando o vídeo… tentativa ${retries}/4`;
      retryTimer = setTimeout(() => { retryTimer = undefined; startStream(current); }, 5000);
    } else destroy(message);
  }

  async function startStream(current) {
    if (!active || current !== generation) return;
    clearPlayer();
    try {
      video.hidden = false; video.muted = true; video.playsInline = true;
      video.setAttribute('playsinline', ''); video.crossOrigin = 'use-credentials';
      video.onloadedmetadata = () => {
        if (!active || current !== generation) return;
        video.play().catch(() => { if (active && current === generation) status.textContent = 'Toque em reproduzir para iniciar.'; });
      };
      video.onplaying = () => {
        if (current !== generation || !active) return;
        retries = 0; status.textContent = video.videoHeight ? 'Ao vivo · ' + video.videoHeight + 'p' : 'Ao vivo';
      };
      video.onerror = () => retry(current, 'A câmera não entregou vídeo. Tente novamente.');
      const nativeHls = video.canPlayType('application/vnd.apple.mpegurl');
      if (nativeHls && /Apple/.test(navigator.vendor)) {
        video.src = config.mediaStream;
        video.load();
      } else {
        await loadHls();
        if (!active || current !== generation) return;
        if (!window.Hls?.isSupported()) {
          if (!video.canPlayType('application/vnd.apple.mpegurl')) throw Error('Este navegador não oferece reprodução HLS.');
          video.src = config.mediaStream;
          video.load();
        } else {
          hls = new window.Hls({ enableWorker: true, lowLatencyMode: false,
            xhrSetup: request => { request.withCredentials = true; } });
          hls.on(window.Hls.Events.ERROR, (_, data) => {
            if (data.fatal) retry(current, 'A câmera não entregou vídeo. Tente novamente.');
          });
          hls.loadSource(config.mediaStream);
          hls.attachMedia(video);
        }
      }
      renewTimer = setInterval(() => renew(current).catch(() => {
        if (active && current === generation) destroy('Sessão do vídeo encerrada.');
      }), 45000);
    } catch (error) { retry(current, error.message || 'Não foi possível conectar à câmera.'); }
  }

  async function start() {
    if (active || !clerk?.session || document.hidden || document.getElementById('panel').hidden || document.getElementById('cameras').hidden) return;
    active = true; generation += 1; retries = 0;
    const current = generation; button.disabled = true; status.textContent = 'Autorizando vídeo…';
    stopButton.hidden = false;
    try { await renew(current); await startStream(current); }
    catch (error) { if (current === generation) destroy(error.message || 'Não foi possível autorizar a câmera.'); }
  }

  function render() {
    if (host && !document.body.contains(host)) host = undefined;
    if (host) return;
    host = el('section', 'camera-panel'); host.setAttribute('aria-label', 'Câmera do Galpão 017');
    const heading = el('div', 'camera-heading');
    heading.append(el('h2', '', 'Câmera Intelbras'));
    button = el('button', 'camera-button', 'Ver ao vivo'); button.type = 'button'; button.onclick = start;
    heading.append(button);
    video = document.createElement('video'); video.className = 'camera-video';
    video.controls = true; video.preload = 'none'; video.hidden = true;
    status = el('p', 'camera-status', ''); status.setAttribute('role', 'status');
    stopButton = el('button', 'camera-stop', 'Parar vídeo'); stopButton.type = 'button';
    stopButton.hidden = true; stopButton.onclick = () => destroy();
    host.append(heading, video, status, stopButton); document.getElementById('camera-slot').append(host);
  }

  window.GalpaoCamera = { render, start, destroy, setClerk: client => { clerk = client; } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) destroy('Vídeo pausado ao ocultar a aba.'); });
})();
