// FloatMini — ponte de volume (roda no "mundo" da página do YouTube).
//
// O YouTube e o YouTube Music guardam o próprio volume e o reaplicam sozinhos
// (troca de faixa, qualidade, anúncio). Este script recebe o volume escolhido
// na janela flutuante, aplica pela API do player e, se o site mudar o volume
// por conta própria, devolve o valor escolhido. Se a pessoa mexer no volume
// do próprio site (barra, roda do mouse, setas, M), o site passa a valer.
(() => {
  'use strict';
  if (window.__floatminiVolume) return;
  window.__floatminiVolume = true;

  // Controles de volume do site. O layout do YouTube Music muda com frequência,
  // então além dos seletores conhecidos vale qualquer elemento com "volume" no
  // id, classe ou rótulo. A linha do tempo também usa sliders.
  const SITE_VOLUME =
    '.ytp-volume-area, .ytp-volume-panel, .ytp-mute-button, #volume-slider, #expand-volume-slider, #expand-volume';
  const VOLUME_WORD = /volume|mute|mudo|som\b/i;
  let desired = null; // { percent, muted }
  let applying = false; // eventos disparados pela própria extensão

  // Nos Shorts o player é outro (#shorts-player); o #movie_player pode ter
  // ficado escondido de um vídeo aberto antes.
  const player = () => {
    const ids = location.pathname.startsWith('/shorts') ? ['shorts-player', 'movie_player'] : ['movie_player'];
    for (const id of ids) {
      const p = document.getElementById(id);
      if (p && typeof p.setVolume === 'function') return p;
    }
    return null;
  };

  function sliders() {
    const out = [];
    for (const sel of ['#volume-slider', '#expand-volume-slider']) {
      for (const s of document.querySelectorAll(sel)) out.push(s);
    }
    return out;
  }

  function apply() {
    if (!desired) return;
    applying = true;
    try {
      applyNow();
    } finally {
      applying = false;
    }
  }

  function applyNow() {
    const p = player();
    if (p) {
      if (!desired.muted && p.getVolume?.() !== desired.percent) p.setVolume(desired.percent);
      if (desired.muted && !p.isMuted?.()) p.mute();
      if (!desired.muted && p.isMuted?.() !== false) p.unMute();
    }
    // YouTube Music: o controle da barra do site também guarda o volume.
    if (!desired.muted) {
      for (const s of sliders()) {
        if (Number(s.value) !== desired.percent) {
          s.value = desired.percent;
          s.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    }
  }

  // Na troca de música o ID já pode ser o novo e a duração ainda ser zero.
  // Guarde a fração, sem converter pelo tempo da faixa anterior ou do anúncio.
  let pendingSeek = null;
  const trackId = (data) => data?.video_id || new URLSearchParams(location.search).get('v');
  const showingAd = (p) => p.matches('.ad-showing, .ad-interrupting');
  function readyToSeek(p, total) {
    if (!Number.isFinite(total) || total <= 0) return false;
    // Depois de um anúncio a API já informa a duração antes de iniciar a
    // faixa. Buscar nesse intervalo pode interromper o carregamento.
    const state = p.getPlayerState?.();
    return state !== -1 && state !== 3;
  }
  function applyPendingSeek(p, data, total) {
    if (!pendingSeek || showingAd(p)) return;
    if (trackId(data) !== pendingSeek.id) {
      pendingSeek = null;
      return;
    }
    if (!readyToSeek(p, total)) return;
    const target = pendingSeek.fraction * total;
    pendingSeek = null;
    p.seekTo(target, true);
  }

  // Conta para a extensão o volume do player (o mesmo que aparece no site).
  let lastReport = '';
  function report() {
    const p = player();
    if (!p || typeof p.getVolume !== 'function') return;
    // Tempo da música/vídeo atual pela API do player (o <video> do YouTube
    // Music pode continuar contando o tempo da faixa anterior).
    const total = typeof p.getDuration === 'function' ? p.getDuration() : null;
    // Live ou não, direto do player (mais confiável que olhar a página).
    let live = null;
    try {
      const data = p.getVideoData?.();
      if (data && typeof data.isLive === 'boolean') live = data.isLive;
      applyPendingSeek(p, data, total);
    } catch {
      /* versão do player sem essa informação */
    }
    const current = typeof p.getCurrentTime === 'function' ? p.getCurrentTime() : null;
    const detail = JSON.stringify({ percent: p.getVolume(), muted: !!p.isMuted?.(), current, total, live });
    if (detail === lastReport && Date.now() - lastReportAt < 2000) return;
    lastReport = detail;
    lastReportAt = Date.now();
    document.dispatchEvent(new CustomEvent('floatmini:volume-state', { detail }));
  }
  let lastReportAt = 0;

  function siteChanged() {
    if (!desired) return;
    const p = player();
    if (!p) return;
    const percent = p.getVolume?.();
    const muted = p.isMuted?.();
    if ((typeof percent === 'number' && !desired.muted && percent !== desired.percent) || (typeof muted === 'boolean' && muted !== desired.muted)) {
      apply();
    }
  }

  // A pessoa mexeu no volume do próprio site: o site passa a valer e a
  // extensão para de corrigir (até ela mudar o volume na janela flutuante).
  const isVolumeControl = (n) => {
    if (!(n instanceof Element)) return false;
    if (n.matches(SITE_VOLUME)) return true;
    const label = `${n.id} ${typeof n.className === 'string' ? n.className : ''} ${n.getAttribute('aria-label') || ''} ${n.getAttribute('title') || ''}`;
    return VOLUME_WORD.test(label);
  };
  const releaseOnSiteInput = (event) => {
    if (applying || !desired) return;
    if (event.composedPath().some(isVolumeControl)) desired = null;
  };
  for (const type of ['pointerdown', 'wheel', 'input', 'change']) {
    document.addEventListener(type, releaseOnSiteInput, true);
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (!e.isTrusted) return;
      const t = e.target;
      if (t instanceof Element && t.closest('input, textarea, [contenteditable="true"]')) return;
      if (['ArrowUp', 'ArrowDown'].includes(e.key) || e.key === 'm' || e.key === 'M') desired = null;
    },
    true
  );

  // O site trocou o volume: confere na hora e também de tempos em tempos
  // (no YouTube o <video> pode estar na janela flutuante, fora desta página).
  // Só trabalha com a janela flutuante aberta (ou volume travado): aba do
  // YouTube sem janela não fica rodando nada.
  let active = false;
  document.addEventListener('yt-navigate-finish', () => {
    if (!active) return;
    lastReport = '';
    report();
  });
  document.addEventListener('floatmini:active', (event) => {
    active = event.detail === 'true';
    if (!active) pendingSeek = null;
    if (active) {
      lastReport = '';
      report();
    }
  });
  document.addEventListener('volumechange', () => {
    siteChanged();
    if (active) report();
  }, true);
  document.addEventListener('durationchange', () => {
    if (pendingSeek) report();
  }, true);
  setInterval(() => {
    if (!active && !desired) return;
    siteChanged();
    if (active) report();
  }, 700);

  // Ir para um ponto da música/vídeo atual (segundos) pela API do player.
  document.addEventListener('floatmini:seek-player', (event) => {
    try {
      const { time, fraction } = JSON.parse(event.detail);
      const p = player();
      if (typeof p?.seekTo !== 'function') return;
      let target = time;
      if (Number.isFinite(fraction)) {
        const ratio = Math.max(0, Math.min(1, fraction));
        const total = p.getDuration?.();
        if (showingAd(p) || !readyToSeek(p, total)) {
          const id = trackId(p.getVideoData?.());
          if (!active || !id) return;
          pendingSeek = { id, fraction: ratio };
          event.preventDefault();
          return;
        }
        target = ratio * total;
      }
      if (!Number.isFinite(target)) return;
      pendingSeek = null;
      p.seekTo(Math.max(0, target), true);
      event.preventDefault();
      report();
    } catch {
      /* ignora */
    }
  });

  document.addEventListener('floatmini:volume', (event) => {
    let req;
    try {
      req = JSON.parse(event.detail);
    } catch {
      return;
    }
    if (req?.release === true) {
      desired = null;
      return;
    }
    if (!Number.isFinite(req?.volume) || typeof req.muted !== 'boolean') return;
    desired = {
      percent: Math.round(Math.min(1, Math.max(0, req.volume)) * 100),
      muted: req.muted
    };
    apply();
    report();
  });
})();
