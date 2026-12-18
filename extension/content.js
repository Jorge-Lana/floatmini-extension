// FloatMini - content script
//
// Carregado automaticamente no YouTube, YouTube Music e Spotify Web.
// Em outros sites é injetado sob demanda (popup, menu de contexto, atalho).

(() => {
  // Atualizar a extensão deixa o script antigo "órfão" na aba (chrome.* para
  // de funcionar) e o novo roda em outro mundo isolado, então uma flag em
  // window não serve. A checagem é pelo DOM: o script antigo, se ainda for
  // válido, responde ao "hello"; se for órfão, se desativa e limpa tudo.
  const ALIVE_ATTR = 'data-floatmini-alive';
  const isContextValid = () => {
    try {
      return !!chrome.runtime?.id;
    } catch {
      return false;
    }
  };
  if (!isContextValid()) return;
  document.documentElement.removeAttribute(ALIVE_ATTR);
  document.dispatchEvent(new CustomEvent('floatmini:hello'));
  if (document.documentElement.hasAttribute(ALIVE_ATTR)) return; // já há um script válido
  const lifecycle = new AbortController();
  const listenerOpts = (extra = {}) => ({ ...extra, signal: lifecycle.signal });
  let refreshTimerId = null;
  const ORPHAN_IDS = ['floatmini-prompt', 'floatmini-toast', 'floatmini-video-btn', 'floatmini-trigger-btn', 'floatmini-native-btn'];
  const disposeOrphan = () => {
    lifecycle.abort();
    clearInterval(refreshTimerId);
    for (const id of ORPHAN_IDS) document.getElementById(id)?.remove();
  };
  document.addEventListener(
    'floatmini:hello',
    () => {
      if (isContextValid()) document.documentElement.setAttribute(ALIVE_ATTR, '1');
      else disposeOrphan();
    },
    { signal: lifecycle.signal }
  );

  const host = location.hostname;
  const SITE =
    host === 'music.youtube.com' ? 'youtube-music'
    : host === 'youtube.com' || host.endsWith('.youtube.com') ? 'youtube'
    : host === 'open.spotify.com' ? 'spotify'
    : host === 'netflix.com' || host.endsWith('.netflix.com') ? 'netflix'
    : host === 'soundcloud.com' || host.endsWith('.soundcloud.com') ? 'soundcloud'
    : host === 'deezer.com' || host.endsWith('.deezer.com') ? 'deezer'
    : 'other';
  const IS_MUSIC_SITE = ['youtube-music', 'spotify', 'soundcloud', 'deezer'].includes(SITE);

  // Traduções da janela flutuante e dos botões na página (pt é o padrão).
  const I18N = {
    "AO VIVO": { "en": "LIVE", "es": "EN VIVO" },
    "Voltar para o ao vivo": { "en": "Jump to live", "es": "Ir al directo" },
    "Legenda menor": {
      "en": "Smaller subtitles",
      "es": "Subtítulos más pequeños"
    },
    "Legenda maior": {
      "en": "Bigger subtitles",
      "es": "Subtítulos más grandes"
    },
    "Play/Pausar (espaço)": {
      "en": "Play/Pause (space)",
      "es": "Reproducir/Pausar (espacio)"
    },
    "Velocidade": {
      "en": "Speed",
      "es": "Velocidad"
    },
    "Voltar 10 segundos (←)": {
      "en": "Back 10 seconds (←)",
      "es": "Atrás 10 segundos (←)"
    },
    "Avançar 10 segundos (→)": {
      "en": "Forward 10 seconds (→)",
      "es": "Adelante 10 segundos (→)"
    },
    "Clique ou arraste para mudar o tempo": {
      "en": "Click or drag to change the time",
      "es": "Haz clic o arrastra para cambiar el tiempo"
    },
    "Tempo do vídeo": {
      "en": "Video time",
      "es": "Tiempo del video"
    },
    "Vídeo anterior (↑)": {
      "en": "Previous video (↑)",
      "es": "Video anterior (↑)"
    },
    "Próximo vídeo (↓)": {
      "en": "Next video (↓)",
      "es": "Siguiente video (↓)"
    },
    "Play (espaço)": {
      "en": "Play (space)",
      "es": "Reproducir (espacio)"
    },
    "Pausar (espaço)": {
      "en": "Pause (space)",
      "es": "Pausar (espacio)"
    },
    "Mudo (M)": {
      "en": "Mute (M)",
      "es": "Silenciar (M)"
    },
    "Volume (↑ ↓)": {
      "en": "Volume (↑ ↓)",
      "es": "Volumen (↑ ↓)"
    },
    "Ativar som (M)": {
      "en": "Unmute (M)",
      "es": "Activar sonido (M)"
    },
    "Anterior": {
      "en": "Previous",
      "es": "Anterior"
    },
    "Próxima": {
      "en": "Next",
      "es": "Siguiente"
    },
    "Play/Pausar": {
      "en": "Play/Pause",
      "es": "Reproducir/Pausar"
    },
    "Ordem aleatória": {
      "en": "Shuffle",
      "es": "Aleatorio"
    },
    "Repetir": {
      "en": "Repeat",
      "es": "Repetir"
    },
    "Ordem aleatória: ligada": {
      "en": "Shuffle: on",
      "es": "Aleatorio: activado"
    },
    "Ordem aleatória: desligada": {
      "en": "Shuffle: off",
      "es": "Aleatorio: desactivado"
    },
    "Repetir: desligado": {
      "en": "Repeat: off",
      "es": "Repetir: desactivado"
    },
    "Repetir: todas": {
      "en": "Repeat: all",
      "es": "Repetir: todas"
    },
    "Repetir: só esta música": {
      "en": "Repeat: this song",
      "es": "Repetir: solo esta canción"
    },
    "Nenhum vídeo encontrado nesta página.": {
      "en": "No video found on this page.",
      "es": "No se encontró ningún video en esta página."
    },
    "O navegador não permitiu abrir a janela flutuante nesta página.": {
      "en": "The browser did not allow the floating window on this page.",
      "es": "El navegador no permitió abrir la ventana flotante en esta página."
    },
    "🗗  Clique aqui para abrir a janela flutuante": {
      "en": "🗗  Click here to open the floating window",
      "es": "🗗  Haz clic aquí para abrir la ventana flotante"
    },
    "FloatMini: abrir em janela flutuante sempre no topo (Alt+P)": {
      "en": "FloatMini: open in an always-on-top floating window (Alt+P)",
      "es": "FloatMini: abrir en una ventana flotante siempre visible (Alt+P)"
    },
    "🗗 Flutuar": {
      "en": "🗗 Float",
      "es": "🗗 Flotar"
    },
    "Janela flutuante (FloatMini)": {
      "en": "Floating window (FloatMini)",
      "es": "Ventana flotante (FloatMini)"
    },
    "Janela flutuante sempre no topo (Alt+P)": {
      "en": "Always-on-top floating window (Alt+P)",
      "es": "Ventana flotante siempre visible (Alt+P)"
    },
    "Pular abertura": {
      "en": "Skip intro",
      "es": "Saltar intro"
    },
    "Próximo episódio": {
      "en": "Next episode",
      "es": "Siguiente episodio"
    },
    "A seguir: ": {
      "en": "Up next: ",
      "es": "A continuación: "
    },
    "Volume": {
      "en": "Volume",
      "es": "Volumen"
    }
  };
  const UI_LANG = (() => {
    try {
      return (chrome.i18n?.getUILanguage?.() || 'pt').slice(0, 2).toLowerCase();
    } catch {
      return 'pt';
    }
  })();
  // Português fica como está; qualquer outro idioma sem tradução usa o inglês.
  const L = (pt) => (UI_LANG === 'pt' ? pt : I18N[pt]?.[UI_LANG] ?? I18N[pt]?.en ?? pt);

  const VIDEO_AUTO_SIZE = { width: 480, height: 270 };
  const MUSIC_WIDGET_SIZE = { width: 320, height: 380 };
  const SPEEDS = [1, 1.25, 1.5, 2];

  // ---------------------------------------------------------------------------
  // Preferências (popup)
  // ---------------------------------------------------------------------------
  const settings = { pipSize: 'auto', feedAutoAdvance: false, windowSizes: {}, captionScale: {} };

  chrome.storage.local.get(['pipSize', 'feedAutoAdvance', 'windowSizes', 'captionScale'], (res) => {
    if (res?.pipSize) settings.pipSize = res.pipSize;
    settings.feedAutoAdvance = !!res?.feedAutoAdvance;
    if (res?.windowSizes && typeof res.windowSizes === 'object') settings.windowSizes = res.windowSizes;
    if (res?.captionScale && typeof res.captionScale === 'object') settings.captionScale = res.captionScale;
  });

  // Tamanho da janela: lembra o último, separado para vídeo, música e vídeo curto.
  const windowKind = () => (IS_MUSIC_SITE ? 'music' : isFeedPage() ? 'feed' : 'video');
  function rememberedSize(kind) {
    const s = settings.windowSizes?.[kind];
    const min = MIN_WINDOW[kind];
    return s && s.width >= min.width && s.height >= min.height ? { width: Math.round(s.width), height: Math.round(s.height) } : null;
  }
  function rememberWindowSize(pipWindow, kind) {
    let timer = null;
    const save = () => {
      const width = pipWindow.innerWidth;
      const height = pipWindow.innerHeight;
      const min = MIN_WINDOW[kind];
      if (!(width >= min.width && height >= min.height)) return;
      settings.windowSizes = { ...settings.windowSizes, [kind]: { width, height } };
      try {
        chrome.storage.local.set({ windowSizes: settings.windowSizes });
      } catch {
        /* ignora */
      }
    };
    pipWindow.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(save, 400);
    });
    pipWindow.addEventListener('pagehide', () => {
      clearTimeout(timer);
      save();
    }, { once: true });
  }

  // Tamanho mínimo da janela: menor que isso os controles não cabem.
  // O navegador deixa encolher quase até sumir; quando a pessoa solta a
  // borda abaixo do mínimo, a janela volta para o mínimo.
  const MIN_WINDOW = { music: { width: 260, height: 88 }, video: { width: 240, height: 135 }, feed: { width: 180, height: 300 } };
  function enforceMinSize(pipWindow, kind) {
    const min = MIN_WINDOW[kind] || MIN_WINDOW.video;
    let timer = null;
    const check = () => {
      const w = pipWindow.innerWidth;
      const h = pipWindow.innerHeight;
      if (!(w > 0 && h > 0) || (w >= min.width && h >= min.height)) return;
      try {
        pipWindow.resizeTo(Math.max(w, min.width) + (pipWindow.outerWidth - w || 0), Math.max(h, min.height) + (pipWindow.outerHeight - h || 0));
      } catch {
        /* navegador não deixa redimensionar: o layout se ajusta pelo CSS */
      }
    };
    pipWindow.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(check, 350);
    });
    // Firefox/Chrome só deixam redimensionar a janela flutuante logo depois de
    // um clique nela: no primeiro clique com a janela pequena demais, ela volta
    // para o mínimo.
    pipWindow.addEventListener('pointerdown', check, true);
    pipWindow.addEventListener('keydown', check, true);
    pipWindow.addEventListener('pagehide', () => clearTimeout(timer), { once: true });
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.pipSize) settings.pipSize = changes.pipSize.newValue || 'auto';
    if (changes.feedAutoAdvance) settings.feedAutoAdvance = !!changes.feedAutoAdvance.newValue;
    // Outra aba salvou um tamanho/legenda: sem isto, a próxima gravação
    // desta aba apagaria o que a outra guardou.
    if (changes.windowSizes) settings.windowSizes = changes.windowSizes.newValue || {};
    if (changes.captionScale) settings.captionScale = changes.captionScale.newValue || {};
  });

  // Conta quantas vezes a janela abriu (o menu usa para pedir avaliação).
  function countFloatOpen() {
    try {
      chrome.storage.local.get(['floatCount'], (res) => {
        chrome.storage.local.set({ floatCount: (Number(res?.floatCount) || 0) + 1 });
      });
    } catch {
      /* sem storage: ignora */
    }
  }

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------
  const $ = (selector, root = document) => root.querySelector(selector);

  // Busca que também entra em Shadow DOM (abertos e fechados). O YouTube
  // Music passou a usar componentes com shadow root, onde querySelector comum
  // não enxerga a barra do player.
  function shadowRootOf(el) {
    if (el.shadowRoot) return el.shadowRoot;
    try {
      // Chrome: chrome.dom; Firefox: propriedade disponível só para extensões.
      return chrome.dom?.openOrClosedShadowRoot?.(el) || el.openOrClosedShadowRoot || null;
    } catch {
      return null;
    }
  }

  const rootsCache = new WeakMap();
  function allRoots(base = document) {
    const now = Date.now();
    const cached = rootsCache.get(base);
    if (cached && now - cached.at < 1500) return cached.roots;
    const roots = [];
    const visit = (root) => {
      roots.push(root);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
      for (let node = walker.currentNode; node; node = walker.nextNode()) {
        if (node.nodeType !== 1) continue;
        const sr = shadowRootOf(node);
        if (sr) visit(sr);
      }
    };
    visit(base);
    rootsCache.set(base, { at: now, roots });
    return roots;
  }

  function deepAll(selector, base = document) {
    const out = [];
    for (const root of allRoots(base)) out.push(...root.querySelectorAll(selector));
    if (base !== document && base.matches?.(selector)) out.unshift(base);
    return out;
  }
  // Primeiro a página normal (rápido); só varre os shadow roots se não achar.
  // Mesmo resultado de deepAll(...)[0], que começa pela própria página.
  const deep$ = (selector, base = document) => {
    if (base !== document && base.matches?.(selector)) return base;
    return base.querySelector(selector) || deepAll(selector, base)[0] || null;
  };

  // O YouTube Music pode ter as duas barras na página (uma escondida):
  // prefere a que está na tela.
  function findYtMusicBar() {
    const found = [
      ...deepAll('ytmusic-miniplayer'),
      ...deepAll('ytmusic-player-bar'),
      deep$('#play-pause-button')?.closest('ytmusic-player-bar, footer, [class*="player-bar"]')
    ].filter(Boolean);
    return found.find(isVisible) || found[0] || null;
  }

  // Linhas de lista/fila do YouTube Music (têm 👍 próprio no hover).
  const YTM_LIST_ROWS =
    'ytmusic-responsive-list-item-renderer, ytmusic-player-queue-item, ytmusic-two-row-item-renderer, ytmusic-shelf-renderer, ytmusic-playlist-shelf-renderer, ytmusic-section-list-renderer';

  // Componentes do YouTube (yt-icon-button, tp-yt-paper-icon-button...) às
  // vezes só reagem ao clique no <button> interno.
  function clickableOf(el) {
    if (el.tagName.includes('-')) return deep$('button', el) || el;
    return el;
  }

  function clickFirst(selectors, root = document) {
    for (const selector of selectors) {
      const found = deepAll(selector, root);
      const el = found.find(isVisible) || found[0];
      if (el) {
        clickableOf(el).click();
        return true;
      }
    }
    return false;
  }

  // Simula um atalho de teclado do próprio site (plano B quando o botão
  // muda de nome/lugar numa atualização do layout).
  function pressSiteShortcut(key) {
    const target = document.body;
    if (!target) return false;
    const init = { key, code: `Key${key.toUpperCase()}`, bubbles: true, cancelable: true, composed: true };
    target.dispatchEvent(new KeyboardEvent('keydown', init));
    target.dispatchEvent(new KeyboardEvent('keyup', init));
    return true;
  }

  // Metadados que o próprio site publica para o sistema operacional
  // (Media Session). Mais estável que ler o HTML do player.
  function mediaSessionInfo() {
    const meta = navigator.mediaSession?.metadata;
    if (!meta) return null;
    const artwork = [...(meta.artwork || [])].sort(
      (a, b) => parseInt(b.sizes || '0', 10) - parseInt(a.sizes || '0', 10)
    )[0];
    return { title: meta.title, artist: meta.artist, cover: artwork?.src };
  }

  // Estado de um botão liga/desliga lido do próprio site.
  function pressedOf(el) {
    if (!el) return null;
    const node = el.matches('[aria-pressed],[aria-checked]') ? el : deep$('[aria-pressed],[aria-checked]', el);
    const value = node?.getAttribute('aria-pressed') ?? node?.getAttribute('aria-checked');
    if (value === 'true') return true;
    if (value === 'false') return false;
    if (value === 'mixed') return 'mixed';
    return null;
  }

  // "Repetir tudo" / "Repeat one" / "Repetição desativada"... -> modo.
  function repeatFromLabel(text) {
    if (!text) return null;
    if (/\b(one|uma|única|unica|esta|this)\b/i.test(text)) return 'one';
    if (/(desativad|off\b|none|sem repet|não repet)/i.test(text)) return 'off';
    if (/\b(all|tudo|todas)\b/i.test(text)) return 'all';
    return null;
  }

  function findButton(selectors) {
    let fallback = null;
    for (const selector of selectors) {
      const found = deepAll(selector);
      const el = found.find(isVisible);
      if (el) return el;
      fallback ??= found[0];
    }
    return fallback || null;
  }

  function ytMusicState() {
    const bar = findYtMusicBar();
    const attr = (name) => bar?.getAttribute(name) ?? bar?.getAttribute(`${name}_`);
    let repeat = { NONE: 'off', ALL: 'all', ONE: 'one' }[(attr('repeat-mode') || '').toUpperCase()] || null;
    const repeatBtn = findButton(['.ytmusicPlayerControlsRepeatButton button', 'ytmusic-player-bar .repeat', '#right-controls .repeat', 'yt-icon-button.repeat']);
    if (!repeat && repeatBtn) {
      const inner = clickableOf(repeatBtn);
      repeat =
        repeatFromLabel(repeatBtn.getAttribute('title')) ||
        repeatFromLabel(inner.getAttribute('title')) ||
        repeatFromLabel(inner.getAttribute('aria-label') || repeatBtn.getAttribute('aria-label'));
    }
    let shuffle = null;
    const shuffleAttr = attr('shuffle-on');
    if (shuffleAttr !== null && shuffleAttr !== undefined) shuffle = shuffleAttr !== 'false';
    if (shuffle === null) {
      const shuffleBtn = findButton(['.ytmusicPlayerControlsShuffleButton button', 'ytmusic-player-bar .shuffle', '#right-controls .shuffle', 'yt-icon-button.shuffle']);
      const p = pressedOf(shuffleBtn);
      if (p !== null) shuffle = p === true;
      // Layout novo: o wrapper ganha uma classe de "ativo" quando ligado.
      else if (shuffleBtn) {
        const classes = `${shuffleBtn.className} ${shuffleBtn.parentElement?.className || ''}`;
        if (/(Active|Selected|Toggled|Enabled)\b/.test(classes)) shuffle = true;
      }
    }
    return { shuffle, repeat };
  }

  function spotifyState() {
    const shuffleP = pressedOf($('[data-testid="control-button-shuffle"]'));
    const repeatP = pressedOf($('[data-testid="control-button-repeat"]'));
    // Spotify: aria-checked="mixed" = repetir só esta música.
    const repeat = repeatP === 'mixed' ? 'one' : repeatP === true ? 'all' : repeatP === false ? 'off' : null;
    return { shuffle: shuffleP === null ? null : shuffleP === true, repeat };
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = getComputedStyle(el);
    return el.getClientRects().length > 0 && style.visibility !== 'hidden' && style.display !== 'none';
  }

  function seekTo(video, time) {
    const max = Number.isFinite(video.duration) ? video.duration : Infinity;
    const target = Math.min(max, Math.max(0, time));
    if (SITE === 'netflix') {
      // A Netflix trava se o <video> for alterado direto: usa a API do player.
      const detail = JSON.stringify({ time: target });
      document.dispatchEvent(new CustomEvent('floatmini:seek', { detail }));
      return;
    }
    video.currentTime = target;
  }

  function seekBy(video, seconds) {
    seekTo(video, video.currentTime + seconds);
  }

  function formatClock(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const s = Math.floor(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  }

  // Legendas que o site desenha na página (não no <video>). Ao levar o vídeo
  // para a janela flutuante, o texto é copiado para lá.
  const CAPTION_SELECTORS = [
    '.ytp-caption-window-container .caption-visual-line', // YouTube
    '.player-timedtext-text-container', // Netflix
    '.atvwebplayersdk-captions-text', // Prime Video
    '.hive-subtitle-renderer-line', // Disney+
    '.dss-subtitle-renderer-line',
    '.dss-subtitle-renderer-cue'
  ];

  const nodeText = (node) => (node.innerText ?? node.textContent ?? '').trim();

  // Players que usam faixas de legenda "escondidas" (mode = hidden) e
  // desenham o texto eles mesmos: lê as falas ativas direto da faixa.
  function readTrackCaptions(video) {
    const tracks = [...(video?.textTracks || [])];
    // Faixa "showing" o navegador já desenha dentro do próprio vídeo.
    if (tracks.some((t) => t.mode === 'showing')) return '';
    const lines = [];
    for (const track of tracks) {
      if (track.mode !== 'hidden' || !/^(subtitles|captions)$/.test(track.kind)) continue;
      for (const cue of track.activeCues || []) {
        const text = String(cue.text || '').replace(/<[^>]+>/g, '').trim();
        if (text && !lines.includes(text)) lines.push(text);
      }
    }
    return lines.join('\n');
  }

  // Qualquer outro site (Globoplay, Max, Crunchyroll...): procura, perto do
  // player, um elemento de legenda pelo nome da classe/id.
  const CAPTION_HINT =
    '[class*="subtitle" i], [class*="caption" i], [class*="legenda" i], [class*="timedtext" i], [class*="texttrack" i], [id*="subtitle" i], [id*="caption" i], [id*="legenda" i]';

  // Texto só para leitor de tela (1px, recortado): não é legenda visível.
  function isScreenReaderOnly(node) {
    const rect = node.getBoundingClientRect();
    if ((rect.width > 0 && rect.width <= 2) || (rect.height > 0 && rect.height <= 2)) return true;
    const style = getComputedStyle(node);
    if (style.opacity !== '' && Number(style.opacity) === 0) return true;
    return /rect\(0|1px/.test(style.clip || '') || /inset\(50%/.test(style.clipPath || '');
  }

  // Cada janela tem seu leitor: o texto que já estava na tela ao abrir e
  // nunca muda (título, "Subtítulo:", classificação etária...) não é legenda.
  // Só vale o elemento que aparece depois ou que muda de texto.
  function createNearbyCaptionReader() {
    const seen = new WeakMap(); // nó -> { text, live }
    let first = true;
    return (anchor) => {
      const found = readNearbyCandidates(anchor);
      const live = found.filter(({ node, text }) => {
        const info = seen.get(node);
        if (!info) {
          seen.set(node, { text, live: !first });
          return !first;
        }
        if (info.text !== text) {
          info.text = text;
          info.live = true;
        }
        return info.live;
      });
      first = false;
      const lines = [];
      for (const { node, text } of live) {
        if (live.some((f) => f.node !== node && f.node.contains(node))) continue;
        if (!lines.includes(text)) lines.push(text);
      }
      return lines.join('\n');
    };
  }

  function readNearbyCandidates(anchor) {
    let root = anchor?.nodeType === 1 ? anchor : anchor?.parentElement;
    for (let i = 0; i < 5 && root?.parentElement && root.parentElement !== document.body; i++) root = root.parentElement;
    if (!root) return [];
    const found = [];
    for (const node of root.querySelectorAll(CAPTION_HINT)) {
      if (node.closest('[role="menu"], [role="menuitem"], [role="listbox"], [aria-hidden="true"], button, select')) continue;
      if (node.querySelector('button, input, select, [role="button"]')) continue;
      if (!isVisible(node) || isScreenReaderOnly(node)) continue;
      const text = nodeText(node);
      if (!text || text.length > 300) continue;
      found.push({ node, text });
    }
    return found;
  }

  // YouTube com o botão de legenda (CC) desligado: nenhuma legenda na janela.
  // O site pode deixar o texto da legenda anterior escondido na página.
  function youtubeCaptionsOff() {
    if (SITE !== 'youtube') return false;
    const cc = document.querySelector('#movie_player .ytp-subtitles-button, .ytp-subtitles-button');
    return cc?.getAttribute('aria-pressed') === 'false';
  }

  function readSiteCaptions(video, anchor, readNearby) {
    if (youtubeCaptionsOff()) return '';
    const local = anchor?.nodeType === 1 ? anchor : anchor?.parentElement;
    const player = local?.closest('#movie_player, #shorts-player, .html5-video-player, .watch-video') || local;
    const scope = document.querySelector('video') ? player : document;
    for (const sel of CAPTION_SELECTORS) {
      const lines = [];
      for (const node of scope?.querySelectorAll(sel) || []) {
        if (!isVisible(node)) continue; // texto escondido não é legenda na tela
        const text = nodeText(node);
        if (text && !lines.includes(text)) lines.push(text);
      }
      if (lines.length) return lines.join('\n');
    }
    // Em feeds (TikTok, Reels) o texto do post fica perto do vídeo e
    // pareceria legenda: lá só vale a faixa de legenda.
    if (SITE === 'youtube' || SITE === 'youtube-music') return '';
    return readTrackCaptions(video) || (isFeedPage() ? '' : readNearby(anchor));
  }

  function cleanTitle(title) {
    return (title || '')
      .replace(/^\(\d+\)\s*/, '') // contador de notificações do YouTube
      .replace(/\s*[-|]\s*YouTube( Music)?$/, '')
      .trim() || 'FloatMini';
  }

  function parseClock(text) {
    if (!text) return NaN;
    return text.trim().split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
  }

  // Feeds de vídeos curtos (um embaixo do outro): YouTube Shorts, TikTok e
  // Reels do Instagram. Neles a janela ganha botões de anterior/próximo.
  const IS_INSTAGRAM = host === 'instagram.com' || host.endsWith('.instagram.com');
  const IS_TIKTOK = host === 'tiktok.com' || host.endsWith('.tiktok.com');

  function isFeedPage() {
    if (SITE === 'youtube') return location.pathname.startsWith('/shorts');
    if (IS_TIKTOK) return true;
    // Instagram: Reels e também a página inicial (um post embaixo do outro).
    if (IS_INSTAGRAM) return location.pathname === '/' || /^\/(reels?)(\/|$)/.test(location.pathname);
    return false;
  }

  // Perfil do Instagram (grade de posts): a extensão fica desligada.
  const INSTAGRAM_ROUTES = /^\/(explore|reels?|direct|accounts|stories|p|tv|about|legal|web|developer|emails|challenge|session)(\/|$)/;
  function isInstagramProfile() {
    if (!IS_INSTAGRAM) return false;
    const path = location.pathname;
    if (path === '/' || INSTAGRAM_ROUTES.test(path)) return false;
    return /^\/[^/]+\/((reels|tagged|saved)\/?)?$/.test(path);
  }

  // Vídeo do feed que está na tela: tocando e mais visível no viewport.
  function findFeedVideo(exclude = null) {
    const videos = [...document.querySelectorAll('video')].filter((v) => v !== exclude);
    if (!videos.length) return null;
    const visibleArea = (v) => {
      const r = v.getBoundingClientRect();
      const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      return w * h;
    };
    const score = (v) => (v.paused ? 0 : 1e9) + visibleArea(v);
    return videos.sort((a, b) => score(b) - score(a))[0];
  }

  // O YouTube Music deixa um segundo <video> pré-carregando a próxima música.
  // Ao trocar de faixa, o que toca pode ser o outro: vale o que está tocando.
  function findYtMusicMedia() {
    const videos = deepAll('video');
    if (!videos.length) return null;
    const score = (v) => (v.paused ? 0 : 4) + (v.duration > 0 ? 2 : 0) + (v.classList.contains('html5-main-video') ? 1 : 0);
    return videos.sort((a, b) => score(b) - score(a))[0];
  }

  // Tempo mostrado pelo próprio YouTube Music ("0:47 / 3:12" ou a barra de
  // progresso do site). É a fonte certa: com a reprodução sem pausa entre
  // faixas, o <video> continua contando o tempo da música anterior.
  function ytMusicClock() {
    // 1º: API do player (a mais certa), informada pelo yt-volume.js.
    if (freshPlayerClock()) {
      const elapsed = (Date.now() - playerClock.at) / 1000;
      const playing = findYtMusicMedia()?.paused === false;
      return { current: Math.min(playerClock.total, playerClock.current + (playing ? elapsed : 0)), total: playerClock.total };
    }
    const root = findYtMusicBar();
    const slider = deep$('#progress-bar');
    const now = Number(slider?.getAttribute('aria-valuenow')?.trim() || NaN);
    const max = Number(slider?.getAttribute('aria-valuemax'));
    if (Number.isFinite(now) && max > 0) return { current: now, total: max };
    const text = (root && deep$('.ytMusicMiniPlayerTimeInfo, .time-info', root)?.textContent) || '';
    let m = text.match(/(\d+(?::\d+)+)\s*\/\s*(\d+(?::\d+)+)/);
    // Layouts novos: procura o "0:05 / 3:31" em qualquer texto da barra.
    if (!m && root) {
      const node = deepAll('span, div, yt-formatted-string', root).find((n) => n.childElementCount === 0 && /^\s*\d+(:\d+)+\s*\/\s*\d+(:\d+)+\s*$/.test(n.textContent || ''));
      m = node?.textContent.match(/(\d+(?::\d+)+)\s*\/\s*(\d+(?::\d+)+)/) || null;
    }
    if (!m) return null;
    const current = parseClock(m[1]);
    const total = parseClock(m[2]);
    return total > 0 ? { current, total } : null;
  }

  function findMainVideo() {
    if (isFeedPage()) return findFeedVideo();
    if (SITE === 'youtube-music') return findYtMusicMedia();
    if (SITE === 'youtube') {
      const ytVideo = $('#movie_player video.html5-main-video') || $('video.html5-main-video');
      if (ytVideo) return ytVideo;
    }
    const videos = SITE === 'youtube-music' ? deepAll('video') : [...document.querySelectorAll('video')];
    if (!videos.length) return null;
    // Prefere o vídeo tocando e, depois, o maior na tela.
    const score = (v) => {
      const rect = v.getBoundingClientRect();
      return (v.paused ? 0 : 1e7) + rect.width * rect.height;
    };
    return videos.sort((a, b) => score(b) - score(a))[0];
  }

  // ---------------------------------------------------------------------------
  // Controles por site (aleatório, repetir, anterior, próxima...)
  // ---------------------------------------------------------------------------
  const SITE_CONTROLS = {
    'youtube-music': {
      root: () => findYtMusicBar(),
      title: (root) => root && deep$('.ytmusicTrackInfoTitle, .content-info-wrapper .title, .title', root)?.textContent,
      artist: (root) => root && deep$('.ytmusicTrackInfoByline, .content-info-wrapper .byline, .byline', root)?.textContent,
      cover: (root) => root && deep$('img.ytmusicTrackInfoThumbnail, .thumbnail-image-wrapper img, img.image', root)?.src,
      isPlaying: () => {
        const v = findMainVideo();
        return !!v && !v.paused;
      },
      progress: () => {
        const clock = ytMusicClock();
        if (clock) return clock;
        const v = findMainVideo();
        return v ? { current: v.currentTime, total: v.duration } : null;
      },
      seek: (fraction) => {
        // Mesmo sem duração, a ponte pode guardar a fração para a faixa que está carregando.
        const time = freshPlayerClock() ? fraction * playerClock.total : undefined;
        const detail = JSON.stringify({ fraction, time });
        const request = new CustomEvent('floatmini:seek-player', { detail, cancelable: true });
        if (!document.dispatchEvent(request)) return;
        const v = findMainVideo();
        if (!v) return;
        const clock = ytMusicClock();
        if (clock) {
          // O <video> pode ter as músicas anteriores no começo: desloca a
          // partir do início da música atual.
          const start = v.currentTime - clock.current;
          v.currentTime = Math.max(0, start + fraction * clock.total);
        } else if (v.duration > 0) {
          v.currentTime = fraction * v.duration;
        }
      },
      buttons: {
        // Layout novo (ytmusic-miniplayer) primeiro, depois o antigo.
        prev: ['.ytmusicPlayerControlsPreviousButton button', '.previous-button', '[aria-label*="anterior" i]', '[aria-label*="previous" i]'],
        play: ['.ytmusicPlayerControlsPlayPauseButton button', '#play-pause-button', '.play-pause-button'],
        next: ['.ytmusicPlayerControlsNextButton button', '.next-button', '[aria-label*="próxima" i]', '[aria-label*="next" i]'],
        shuffle: ['.ytmusicPlayerControlsShuffleButton button', '.shuffle', '[aria-label*="aleat" i]', '[aria-label*="shuffle" i]', '[title*="aleat" i]'],
        repeat: ['.ytmusicPlayerControlsRepeatButton button', '.repeat', '[aria-label*="repet" i]', '[aria-label*="repeat" i]', '[title*="repet" i]']
      },
      // Fora da barra do player, só classes específicas (aria-label solto
      // pegaria o botão "Aleatório" de álbuns/playlists ou setas de carrossel).
      globalButtons: {
        prev: ['.ytmusicPlayerControlsPreviousButton button', 'ytmusic-player-bar .previous-button', '#left-controls .previous-button'],
        play: ['.ytmusicPlayerControlsPlayPauseButton button', 'ytmusic-player-bar #play-pause-button', '#left-controls #play-pause-button'],
        next: ['.ytmusicPlayerControlsNextButton button', 'ytmusic-player-bar .next-button', '#left-controls .next-button'],
        shuffle: ['.ytmusicPlayerControlsShuffleButton button', 'ytmusic-player-bar .shuffle', '#right-controls .shuffle', 'yt-icon-button.shuffle'],
        repeat: ['.ytmusicPlayerControlsRepeatButton button', 'ytmusic-player-bar .repeat', '#right-controls .repeat', 'yt-icon-button.repeat']
      },
      state: ytMusicState,
      upNext: ytMusicUpNext,
      // Atalhos de teclado do YouTube Music, usados como último recurso.
      shortcuts: { shuffle: 's', repeat: 'r', next: 'j', prev: 'k' }
    },
    spotify: {
      root: () => $('[data-testid="now-playing-bar"]') || $('footer') || document,
      title: () =>
        $('[data-testid="now-playing-widget"] [data-testid="context-item-link"]')?.textContent,
      artist: () =>
        $('[data-testid="now-playing-widget"] [data-testid="context-item-info-artist"]')?.textContent,
      cover: () =>
        ($('[data-testid="now-playing-widget"] [data-testid="cover-art-image"]') ||
          $('[data-testid="now-playing-widget"] img'))?.src,
      isPlaying: () => {
        const label = $('[data-testid="control-button-playpause"]')?.getAttribute('aria-label') || '';
        return /paus/i.test(label); // "Pausar" / "Pause" = está tocando
      },
      progress: () => {
        const current = parseClock($('[data-testid="playback-position"]')?.textContent);
        const text = ($('[data-testid="playback-duration"]')?.textContent || '').trim();
        // Com "tempo restante" ligado o Spotify mostra "-2:10".
        const value = parseClock(text.replace(/^[-−–]\s*/, ''));
        return { current, total: /^[-−–]/.test(text) ? current + value : value };
      },
      // A barra de progresso do Spotify é um <input type=range> controlado pelo React.
      seek: (fraction) => {
        const input = $('[data-testid="playback-progressbar"] input[type="range"]');
        if (!input) return;
        const min = Number(input.min || 0);
        const max = Number(input.max || 1);
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, String(min + fraction * (max - min)));
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      },
      buttons: {
        prev: ['[data-testid="control-button-skip-back"]'],
        play: ['[data-testid="control-button-playpause"]'],
        next: ['[data-testid="control-button-skip-forward"]'],
        shuffle: ['[data-testid="control-button-shuffle"]'],
        repeat: ['[data-testid="control-button-repeat"]']
      },
      state: spotifyState
    },
    // SoundCloud e Deezer: nome, artista e capa vêm da Media Session (o mini
    // player usa isso primeiro); os botões são os do próprio site.
    soundcloud: {
      root: () => $('.playControls') || document,
      title: () => $('.playbackSoundBadge__titleLink')?.getAttribute('title') || $('.playbackSoundBadge__titleLink span[aria-hidden]')?.textContent,
      artist: () => $('.playbackSoundBadge__lightLink')?.getAttribute('title') || $('.playbackSoundBadge__lightLink')?.textContent,
      cover: () => {
        const bg = $('.playbackSoundBadge__avatar .sc-artwork span, .playbackSoundBadge__avatar span')?.style?.backgroundImage || '';
        return bg.match(/url\(["']?([^"')]+)/)?.[1];
      },
      isPlaying: () => !!$('.playControls__play.playing'),
      progress: () => ({
        current: parseClock($('.playbackTimeline__timePassed span[aria-hidden="true"]')?.textContent || $('.playbackTimeline__timePassed')?.textContent),
        total: parseClock($('.playbackTimeline__duration span[aria-hidden="true"]')?.textContent || $('.playbackTimeline__duration')?.textContent)
      }),
      // Clica na linha do tempo do site no ponto certo.
      seek: (fraction) => clickAtFraction($('.playbackTimeline__progressWrapper'), fraction),
      buttons: {
        prev: ['.skipControl__previous'],
        play: ['.playControls__play'],
        next: ['.skipControl__next'],
        shuffle: ['.shuffleControl'],
        repeat: ['.repeatControl']
      },
      state: () => {
        const repeat = $('.repeatControl');
        return {
          shuffle: $('.shuffleControl') ? $('.shuffleControl').classList.contains('m-shuffling') : null,
          repeat: !repeat ? null : repeat.classList.contains('m-one') ? 'one' : repeat.classList.contains('m-all') ? 'all' : 'off'
        };
      }
    },
    deezer: {
      root: () => $('[data-testid="player"]') || $('#page_player') || document,
      title: () => $('[data-testid="item_title"]')?.textContent,
      artist: () => $('[data-testid="item_subtitle"]')?.textContent,
      cover: () => $('[data-testid="item_cover"] img')?.src,
      isPlaying: () =>
        !!$('[data-testid="pause_button"], [data-testid="play_button_pause"]') ||
        /paus/i.test($('[data-testid="play_button"]')?.getAttribute('aria-label') || ''),
      progress: () => {
        const current = parseClock($('[data-testid="elapsed_time"]')?.textContent);
        const remaining = parseClock(($('[data-testid="remaining_time"]')?.textContent || '').replace('-', ''));
        const total = parseClock($('[data-testid="duration"]')?.textContent);
        return { current, total: total > 0 ? total : current + remaining };
      },
      seek: (fraction) => clickAtFraction($('[data-testid="progress_bar"], [data-testid="player_progress"]'), fraction),
      buttons: {
        prev: ['[data-testid="previous_track_button"]', '[aria-label*="anterior" i]', '[aria-label*="previous" i]'],
        play: ['[data-testid="play_button"]', '[data-testid="play_button_pause"]', '[data-testid="play_button_play"]', '[data-testid="pause_button"]'],
        next: ['[data-testid="next_track_button"]', '[aria-label*="próxim" i]', '[aria-label*="next" i]'],
        shuffle: ['[data-testid="shuffle_button"]', '[aria-label*="aleat" i]', '[aria-label*="shuffle" i]'],
        repeat: ['[data-testid="repeat_button"]', '[data-testid="repeat_one_button"]', '[aria-label*="repet" i]', '[aria-label*="repeat" i]']
      },
      state: () => ({ shuffle: pressedOf($('[data-testid="shuffle_button"]')), repeat: null })
    },
    youtube: {
      // No YouTube "normal", aleatório/repetir existem só no painel de playlist.
      root: () => $('ytd-playlist-panel-renderer'),
      buttons: {
        shuffle: ['[aria-label*="aleat" i]', '[aria-label*="shuffle" i]'],
        repeat: ['ytd-playlist-loop-button-renderer button', '[aria-label*="repet" i]', '[aria-label*="loop" i]']
      }
    }
  };

  // Clique numa barra de progresso do site, no ponto (0 a 1) pedido.
  function clickAtFraction(bar, fraction) {
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const clientX = rect.left + fraction * rect.width;
    const clientY = rect.top + rect.height / 2;
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      bar.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, button: 0 }));
    }
  }

  // "A seguir": a próxima música da fila do YouTube Music.
  function ytMusicUpNext() {
    const items = deepAll('ytmusic-player-queue-item');
    const current = items.findIndex((item) => item.hasAttribute('selected') || item.getAttribute('play-button-state') === 'playing' || item.getAttribute('play-button-state') === 'paused');
    const next = current >= 0 ? items[current + 1] : null;
    if (!next) return null;
    const title = nodeText(deep$('.song-title', next) || next).split('\n')[0];
    const artist = nodeText(deep$('.byline', next) || next).split('\n')[0];
    return title ? { title, artist: artist === title ? '' : artist } : null;
  }

  function siteAction(name) {
    const cfg = SITE_CONTROLS[SITE];
    if (!cfg) return false;
    const root = cfg.root();
    const selectors = cfg.buttons?.[name];
    if (root && selectors && clickFirst(selectors, root)) return true;
    const global = cfg.globalButtons?.[name];
    if (global && clickFirst(global)) return true;
    const key = cfg.shortcuts?.[name];
    if (key) return pressSiteShortcut(key);
    return false;
  }

  // ---------------------------------------------------------------------------
  // Janela flutuante (Document Picture-in-Picture)
  // ---------------------------------------------------------------------------
  const PIP_CSS = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; }
    body {
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background: #0a0a0a; color: #fff; overflow: hidden; user-select: none;
    }
    button { font: inherit; }
    /* Visual minimalista: ícones brancos, sem caixas em volta. */
    .fm-btn {
      display: inline-flex; align-items: center; justify-content: center;
      background: transparent; color: #fff; border: 0; border-radius: 50%;
      padding: 6px; font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap;
      opacity: 0.88; transition: opacity 0.15s ease, background 0.15s ease, transform 0.1s ease;
    }
    .fm-btn:hover { opacity: 1; background: rgba(255, 255, 255, 0.12); }
    .fm-btn:active { transform: scale(0.92); }
    .fm-btn svg { width: 22px; height: 22px; fill: currentColor; display: block; pointer-events: none; }
    .fm-btn.fm-primary { background: #fff; color: #000; opacity: 1; width: 38px; height: 38px; }
    .fm-btn.fm-primary:hover { background: #e5e5e5; }
    .fm-btn.fm-primary svg { width: 24px; height: 24px; }
    .fm-btn.fm-speed { border-radius: 6px; min-width: 34px; font-variant-numeric: tabular-nums; }

    /* Vídeo */
    body.fm-video { background: #000; }
    .fm-stage { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
    .fm-stage video {
      width: 100% !important; height: 100% !important; object-fit: contain;
      position: static !important; left: auto !important; top: auto !important; transform: none !important;
    }
    /* Degradê escuro embaixo, só com os controles visíveis. */
    .fm-shade {
      position: absolute; left: 0; right: 0; bottom: 0; height: 130px; pointer-events: none;
      background: linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.82));
      opacity: 0; transition: opacity 0.25s ease;
    }
    body.fm-active .fm-shade { opacity: 1; }
    .fm-overlay-bottom {
      position: absolute; left: 0; right: 0; bottom: 0;
      display: flex; align-items: center; flex-wrap: nowrap; gap: 6px; padding: 0 10px 8px;
      opacity: 0; pointer-events: none; transition: opacity 0.25s ease;
    }
    body.fm-active .fm-overlay-bottom { opacity: 1; pointer-events: auto; }
    .fm-overlay-bottom .fm-btn { flex-shrink: 0; }
    /* Linha do tempo fina; engrossa com o mouse em cima. */
    .fm-timeline {
      position: absolute; left: 12px; right: 12px; bottom: 50px;
      display: flex; align-items: center; gap: 10px;
      font-size: 11px; font-variant-numeric: tabular-nums; color: #e5e5e5;
      opacity: 0; pointer-events: none; transition: opacity 0.25s ease;
    }
    body.fm-active .fm-timeline { opacity: 1; pointer-events: auto; }
    .fm-timeline[hidden] { display: none; }
    .fm-timeline input[hidden], .fm-timeline .fm-live { display: none; }
    .fm-timeline.fm-is-live .fm-live {
      display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; margin-left: auto;
      background: none; border: 0; color: #fff; font-family: inherit; font-size: 11px; font-weight: 700; line-height: 1; letter-spacing: 0.04em;
      cursor: default; padding: 4px 2px;
    }
    .fm-timeline.fm-is-live .fm-total { display: none; }
    /* Reservar o espaço do atraso evita deslocar a barra durante o clique no DVR. */
    .fm-timeline.fm-is-live .fm-time { min-width: 9ch; }
    .fm-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #ef4444; }
    .fm-timeline.fm-is-live .fm-live.fm-behind { cursor: pointer; color: #d4d4d4; }
    .fm-timeline.fm-is-live .fm-live.fm-behind .fm-live-dot { background: #a3a3a3; }
    .fm-timeline.fm-is-live .fm-live.fm-behind:hover { color: #fff; }
    .fm-timeline input[type='range'] {
      flex: 1; min-width: 0; height: 3px; cursor: pointer; transition: height 0.15s ease;
      -webkit-appearance: none; appearance: none; border-radius: 3px; outline: none;
      background: linear-gradient(to right, #ef4444 var(--fm-pct, 0%), rgba(255, 255, 255, 0.3) var(--fm-pct, 0%));
    }
    .fm-timeline:hover input[type='range'] { height: 5px; }
    .fm-timeline input[type='range']::-webkit-slider-thumb {
      -webkit-appearance: none; width: 12px; height: 12px; border-radius: 50%; background: #ef4444; border: 0;
      transform: scale(0); transition: transform 0.15s ease;
    }
    .fm-timeline:hover input[type='range']::-webkit-slider-thumb { transform: scale(1); }
    .fm-timeline input[type='range']::-moz-range-thumb { width: 12px; height: 12px; border-radius: 50%; background: #ef4444; border: 0; }
    /* Legendas copiadas do site. */
    .fm-captions {
      position: absolute; left: 50%; bottom: 7%; transform: translateX(-50%);
      width: max-content; max-width: 92%; padding: 2px 10px; border-radius: 4px; text-align: center;
      white-space: pre-line; line-height: 1.3; pointer-events: none;
      font-size: clamp(12px, 4.4vw, 30px); color: #fff; background: rgba(0, 0, 0, 0.6);
      transition: bottom 0.25s ease;
    }
    .fm-captions:empty { display: none; }
    .fm-captions { font-size: calc(clamp(12px, 4.4vw, 30px) * var(--fm-cap, 1)); }
    .fm-overlay-bottom .fm-btn.fm-cc { display: none; border-radius: 6px; min-width: 30px; font-size: 13px; }
    body.fm-has-cc:not(.fm-feed) .fm-overlay-bottom .fm-btn.fm-cc { display: inline-flex; }
    /* Título do episódio (streaming), só com os controles visíveis. */
    .fm-title {
      position: absolute; left: 14px; right: 14px; top: 10px; z-index: 1;
      font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9); opacity: 0; pointer-events: none; transition: opacity 0.25s ease;
    }
    .fm-topshade {
      position: absolute; left: 0; right: 0; top: 0; height: 64px; pointer-events: none;
      background: linear-gradient(rgba(0, 0, 0, 0.7), transparent); opacity: 0; transition: opacity 0.25s ease;
    }
    .fm-title:empty, body.fm-feed .fm-title { display: none; }
    body.fm-active .fm-title:not(:empty) { opacity: 1; }
    body.fm-streaming.fm-active:not(.fm-feed) .fm-topshade { opacity: 1; }
    body.fm-active .fm-captions { bottom: 78px; }
    .fm-overlay-bottom .fm-volume input[type='range'] { width: 70px; }
    /* Janela estreita: ícones menores e volume curto. */
    @media (max-width: 420px) {
      .fm-overlay-bottom { gap: 2px; padding: 0 6px 6px; }
      .fm-btn svg { width: 20px; height: 20px; }
      .fm-btn.fm-primary { width: 34px; height: 34px; }
      .fm-overlay-bottom .fm-volume input[type='range'] { width: 48px; }
    }
    @media (max-width: 300px) {
      .fm-overlay-bottom .fm-volume input[type='range'] { display: none; }
    }
    body.fm-video:not(.fm-active) { cursor: none; }
    /* Feed: setas na lateral, volume no canto; sem os outros controles. */
    .fm-feed-nav {
      position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
      display: none; flex-direction: column; gap: 10px;
      opacity: 0; pointer-events: none; transition: opacity 0.25s ease;
    }
    body.fm-feed .fm-feed-nav { display: flex; }
    body.fm-feed.fm-active .fm-feed-nav { opacity: 1; pointer-events: auto; }
    .fm-feed-nav .fm-btn { width: 40px; height: 40px; background: rgba(0, 0, 0, 0.45); opacity: 1; }
    .fm-feed-nav .fm-btn:hover { background: rgba(0, 0, 0, 0.7); }
    .fm-feed-nav .fm-btn svg { width: 26px; height: 26px; }
    body.fm-feed .fm-timeline,
    body.fm-feed .fm-overlay-bottom > .fm-btn { display: none; }
    body.fm-feed .fm-overlay-bottom { justify-content: flex-end; }
    body.fm-feed .fm-overlay-bottom .fm-volume input[type='range'] { display: block; width: 70px; }
    body.fm-feed .fm-shade { height: 70px; }
    body.fm-feed.fm-active .fm-captions { bottom: 7%; }
    .fm-heart {
      position: absolute; left: 50%; top: 50%; font-size: 84px; color: #ff2d55; pointer-events: none;
      transform: translate(-50%, -50%) scale(0.6); opacity: 0; animation: fm-heart 0.8s ease forwards;
      text-shadow: 0 4px 18px rgba(0, 0, 0, 0.5);
    }
    @keyframes fm-heart { 20% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); } 60% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -60%) scale(1); } }
    .fm-feed-line { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgba(255, 255, 255, 0.25); display: none; pointer-events: none; }
    .fm-feed-line > div { height: 100%; width: 0; background: #fff; }
    body.fm-feed .fm-feed-line { display: block; }
    /* Streaming: botão do site espelhado (pular abertura, próximo episódio). */
    .fm-site-action {
      position: absolute; right: 12px; bottom: 16px; z-index: 2;
      background: rgba(0, 0, 0, 0.6); color: #fff; border: 1px solid rgba(255, 255, 255, 0.6);
      border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 700; cursor: pointer;
      transition: bottom 0.25s ease, background 0.15s ease;
    }
    .fm-site-action:hover { background: rgba(0, 0, 0, 0.85); border-color: #fff; }
    .fm-site-action[hidden] { display: none; }
    body.fm-active .fm-site-action { bottom: 84px; }

    /* Música: miniplayer no estilo do Spotify.
       Janela alta: capa grande com controles por cima, barra e tempos, faixa.
       Janela baixa (até 200px): faixa compacta com capa, nome, play e próxima. */
    body.fm-music { display: flex; flex-direction: column; padding: 8px; gap: 0; background: #121212; }
    .fm-full { display: flex; flex-direction: column; flex: 1; min-height: 0; }
    .fm-art { position: relative; flex: 1; min-height: 0; border-radius: 8px; overflow: hidden; background: #1f1f1f; }
    .fm-art-bg { position: absolute; inset: -20px; background-size: cover; background-position: center; filter: blur(18px) brightness(0.55); }
    .fm-cover { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
    .fm-art-controls {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 6px;
      background: rgba(0, 0, 0, 0.45); opacity: 0; transition: opacity 0.2s ease;
    }
    body.fm-music:hover .fm-art-controls, body.fm-paused .fm-art-controls, .fm-art-controls:focus-within { opacity: 1; }
    .fm-art-controls .fm-btn { color: #fff; opacity: 1; }
    .fm-art-controls .fm-btn svg { width: 20px; height: 20px; }
    .fm-art-controls .fm-btn.fm-primary { width: 48px; height: 48px; background: rgba(0, 0, 0, 0.6); color: #fff; }
    .fm-art-controls .fm-btn.fm-primary:hover { background: rgba(0, 0, 0, 0.8); }
    .fm-art-controls .fm-btn.fm-primary svg { width: 26px; height: 26px; }
    .fm-art-controls .fm-btn.fm-toggle { color: rgba(255, 255, 255, 0.7); }
    .fm-art-controls .fm-btn.fm-toggle.fm-on { color: #1ed760; }
    .fm-art-controls .fm-btn.fm-toggle.fm-on::after { background: #1ed760; }
    .fm-art-controls .fm-volume input[type='range'] { width: 0; opacity: 0; transition: width 0.2s ease, opacity 0.2s ease; }
    .fm-art-controls .fm-volume:hover input[type='range'],
    .fm-art-controls .fm-volume:focus-within input[type='range'] { width: 56px; opacity: 1; }
    .fm-progress { height: 3px; background: rgba(255, 255, 255, 0.25); border-radius: 3px; overflow: hidden; transition: height 0.15s ease; }
    .fm-seek { padding: 7px 0 3px; cursor: pointer; touch-action: none; flex-shrink: 0; }
    .fm-seek:hover .fm-progress { height: 5px; }
    .fm-bar { height: 100%; width: 0%; background: #fff; }
    .fm-seek:hover .fm-bar { background: #1ed760; }
    .fm-times { display: flex; justify-content: space-between; font-size: 10px; color: #b3b3b3; font-variant-numeric: tabular-nums; flex-shrink: 0; }
    .fm-meta { min-width: 0; display: flex; flex-direction: column; gap: 1px; padding-top: 4px; flex-shrink: 0; }
    .fm-track { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fm-artist { font-size: 12px; color: #b3b3b3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .fm-artist[hidden] { display: none; }
    .fm-upnext { font-size: 12px; color: #e5e5e5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; animation: fm-in 0.3s ease; }
    .fm-upnext:empty { display: none; }
    @keyframes fm-in { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
    .fm-mini { display: none; align-items: center; gap: 10px; height: 100%; min-width: 0; }
    .fm-mini-cover { width: 48px; height: 48px; border-radius: 4px; object-fit: cover; flex-shrink: 0; background: #2a2a2a; }
    .fm-mini-meta { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .fm-mini .fm-btn.fm-primary { width: 44px; height: 44px; flex-shrink: 0; }
    .fm-mini .fm-btn.fm-primary svg { width: 26px; height: 26px; }
    .fm-mini .fm-btn { flex-shrink: 0; }
    .fm-mini .fm-btn svg { width: 24px; height: 24px; }
    @media (max-height: 200px) {
      body.fm-music { padding: 8px 12px; }
      .fm-full { display: none; }
      .fm-mini { display: flex; }
    }
    @media (max-height: 200px) and (max-width: 220px) {
      .fm-mini-cover { display: none; }
    }
    /* Se o navegador não deixar voltar ao mínimo: só play e próxima, centralizados. */
    @media (max-height: 200px) and (max-width: 170px) {
      .fm-mini { justify-content: center; }
      .fm-mini-meta { display: none; }
    }
    .fm-volume { display: flex; align-items: center; gap: 4px; }
    .fm-volume .fm-btn { padding: 4px; }
    .fm-volume .fm-btn svg { width: 18px; height: 18px; }
    .fm-volume input[type='range'] {
      -webkit-appearance: none; appearance: none; width: 80px; height: 3px; border-radius: 3px;
      background: linear-gradient(to right, #fff var(--fm-fill, 100%), rgba(255, 255, 255, 0.25) var(--fm-fill, 100%));
      cursor: pointer; outline: none;
    }
    .fm-volume input[type='range']::-webkit-slider-thumb {
      -webkit-appearance: none; width: 11px; height: 11px; border-radius: 50%; background: #fff; border: 0;
    }
    .fm-volume input[type='range']::-moz-range-thumb { width: 11px; height: 11px; border-radius: 50%; background: #fff; border: 0; }
    /* Firefox desenha a trilha por cima do fundo: usa o preenchimento nativo dele. */
    .fm-volume input[type='range']::-moz-range-track { background: rgba(255, 255, 255, 0.25); height: 3px; border-radius: 3px; }
    .fm-volume input[type='range']::-moz-range-progress { background: #fff; height: 3px; border-radius: 3px; }
    /* Aleatório/repetir: cinza desligado, branco com pontinho quando ligado. */
    .fm-btn.fm-toggle { color: #737373; position: relative; }
    .fm-btn.fm-toggle.fm-on { color: #fff; opacity: 1; }
    .fm-btn.fm-toggle.fm-on::after {
      content: ''; position: absolute; left: 50%; bottom: 0; width: 4px; height: 4px; margin-left: -2px;
      border-radius: 50%; background: #fff;
    }
  `;

  function el(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeButton(doc, label, title, onClick) {
    const btn = el(doc, 'button', 'fm-btn', label);
    btn.type = 'button';
    btn.title = title;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function preparePipDocument(pipWindow, bodyClass) {
    const doc = pipWindow.document;
    const style = doc.createElement('style');
    style.textContent = PIP_CSS;
    doc.head.append(style);
    doc.title = 'FloatMini';
    doc.body.className = bodyClass;
    return doc;
  }

  function getVideoPipSize() {
    const size = settings.pipSize;
    if (size && typeof size === 'object' && size.width > 0 && size.height > 0) return size;
    const last = rememberedSize(windowKind());
    if (last) return last;
    // Shorts, TikTok e Reels são verticais: janela em pé.
    if (isFeedPage()) return { width: 300, height: 533 };
    return VIDEO_AUTO_SIZE;
  }

  // Streaming: botões do site de "pular abertura" e "próximo episódio".
  // Seletores conhecidos primeiro; depois, pelo texto do botão.
  const SITE_ACTIONS = [
    {
      kind: 'skip',
      selector:
        '[data-uia="player-skip-intro"], [data-uia="player-skip-recap"], [data-uia="player-skip-preplay"], [data-uia="player-skip-credits"], .atvwebplayersdk-skipelement-button, .skip__button, [data-testid="player-ux-skip-button"]'
    },
    {
      kind: 'next',
      selector:
        '[data-uia="next-episode-seamless-button"], [data-uia="next-episode-seamless-button-draining"], .atvwebplayersdk-nextupcard-button, [data-testid="up-next-play-button"], [data-testid="player-ux-up-next-button"]'
    }
  ];
  const SKIP_TEXT = /(pular|skip|ignorar)\s+(a\s+|o\s+)?(abertura|introdu|intro|recap|resumo|cr[ée]ditos|credits)/i;
  const NEXT_TEXT = /(pr[óo]ximo\s+epis[óo]dio|next\s+episode|assistir\s+(o\s+)?pr[óo]ximo|pr[óo]ximo\s+ep\b)/i;
  const ACTION_LABEL = { skip: L('Pular abertura'), next: L('Próximo episódio') };

  // "Próximo episódio" pelo texto só vale perto do fim: o botão de próximo
  // episódio da barra do player (ex.: Netflix) fica lá o episódio inteiro.
  const NEXT_TEXT_LAST_SECONDS = 120;

  function findSiteAction(video) {
    // YouTube fica de fora (não tem abertura; e "pular" lá é anúncio).
    if ((SITE !== 'other' && SITE !== 'netflix') || isFeedPage()) return null;
    const nearEnd = !!video && (video.ended || (video.duration > 0 && video.duration - video.currentTime <= NEXT_TEXT_LAST_SECONDS));
    for (const { kind, selector } of SITE_ACTIONS) {
      const node = [...document.querySelectorAll(selector)].find(isVisible);
      if (node) return { kind, node, label: shortLabel(nodeText(node), kind) };
    }
    for (const node of document.querySelectorAll('button, [role="button"], a')) {
      // textContent não força o navegador a recalcular a página (innerText sim).
      const text = `${(node.textContent || '').trim()} ${node.getAttribute('aria-label') || ''}`;
      if (text.length > 80 || /an[úu]ncio|\bads?\b/i.test(text)) continue;
      const kind = SKIP_TEXT.test(text) ? 'skip' : NEXT_TEXT.test(text) && nearEnd ? 'next' : null;
      if (kind && isVisible(node)) return { kind, node, label: shortLabel(nodeText(node), kind) };
    }
    return null;
  }

  // O botão da janela copia o visual do botão do site (cor, borda, cantos,
  // fonte), para parecer o do streaming que a pessoa está usando.
  const SITE_STYLE_PROPS = ['backgroundColor', 'color', 'borderRadius', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'fontWeight', 'fontFamily', 'textTransform', 'letterSpacing'];
  const isClear = (color) => !color || color === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(color);

  function copySiteStyle(btn, node) {
    for (const prop of SITE_STYLE_PROPS) btn.style[prop] = '';
    if (!node) return;
    // O fundo pode estar num filho (ex.: <button><div class="fundo">).
    let source = node;
    let style = getComputedStyle(node);
    if (isClear(style.backgroundColor)) {
      const child = [...node.querySelectorAll('*')].find((c) => !isClear(getComputedStyle(c).backgroundColor));
      if (child) {
        source = child;
        style = getComputedStyle(child);
      }
    }
    if (isClear(style.backgroundColor) && !parseFloat(style.borderTopWidth)) return; // sem visual próprio: fica o padrão
    for (const prop of SITE_STYLE_PROPS) {
      const value = (source === node ? style : getComputedStyle(source))[prop];
      if (value) btn.style[prop] = value;
    }
    const text = getComputedStyle(node).color;
    if (!isClear(text) && source !== node) btn.style.color = text;
  }

  function shortLabel(text, kind) {
    const clean = (text || '').replace(/\s+/g, ' ').trim();
    return clean && clean.length <= 28 ? clean : ACTION_LABEL[kind];
  }

  const LIKE_SELECTOR = [
    '[data-e2e="like-icon"]',
    '[data-e2e="browse-like-icon"]',
    '#like-button button',
    'like-button-view-model button',
    'svg[aria-label="Curtir"]',
    'svg[aria-label="Like"]',
    'svg[aria-label="Descurtir"]',
    'svg[aria-label="Unlike"]'
  ].join(', ');

  function findLikeButton(anchor) {
    let node = anchor?.nodeType === 1 ? anchor : anchor?.parentElement;
    for (let i = 0; i < 12 && node && node !== document.body; i++, node = node.parentElement) {
      const hit = node.querySelector(LIKE_SELECTOR);
      if (!hit) continue;
      const btn = hit.closest('button, [role="button"]') || hit;
      const label = `${hit.getAttribute('aria-label') || ''} ${btn.getAttribute('aria-label') || ''}`;
      const liked = btn.getAttribute('aria-pressed') === 'true' || /descurtir|unlike|remover curtida/i.test(label);
      return liked ? null : btn;
    }
    return null;
  }

  function feedButton(dir) {
    const down = dir > 0;
    const selectors =
      SITE === 'youtube'
        ? [`#navigation-button-${down ? 'down' : 'up'} button`, `#navigation-button-${down ? 'down' : 'up'} [role="button"]`]
        : [`button[data-e2e="arrow-${down ? 'down' : 'up'}"]`, `[data-e2e="arrow-${down ? 'down' : 'up'}"] button`];
    for (const sel of selectors) {
      const btn = document.querySelector(sel);
      if (btn && isVisible(btn)) return btn;
    }
    // Rótulos acessíveis ("Próximo vídeo", "Next video", "Anterior"...).
    const label = down ? /(pr[óo]xim|next|seguinte)/i : /(anterior|previous|prev\b)/i;
    return [...document.querySelectorAll('button, [role="button"]')].find(
      (b) => isVisible(b) && label.test(b.getAttribute('aria-label') || '') && /(v[íi]deo|video|reel|short)/i.test(b.getAttribute('aria-label') || '')
    );
  }

  function scrollParent(node) {
    for (let el = node?.parentElement; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 10) return el;
    }
    return null;
  }

  // Vai para o vídeo anterior/próximo do feed: usa o botão do site ou rola
  // a lista uma tela para cima/baixo, como a pessoa faria.
  function moveFeed(dir, near) {
    const btn = feedButton(dir);
    if (btn) {
      btn.click();
      return;
    }
    // Sem botão: leva o próximo/anterior <video> da página para o meio da
    // tela (na página inicial do Instagram há fotos entre os vídeos).
    const videos = [...document.querySelectorAll('video')];
    const target = videos[videos.indexOf(near) + dir];
    if (target && target.scrollIntoView) {
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const box = scrollParent(near);
    if (box) box.scrollBy({ top: dir * box.clientHeight, behavior: 'smooth' });
    else window.scrollBy({ top: dir * innerHeight, behavior: 'smooth' });
  }

  function waitFor(check, timeoutMs, signal, stepMs = 120) {
    return new Promise((resolve) => {
      const started = Date.now();
      let timer;
      const finish = (value) => {
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
        resolve(value);
      };
      const cancel = () => finish(null);
      if (signal.aborted) return cancel();
      signal.addEventListener('abort', cancel, { once: true });
      const tick = () => {
        const found = check(Date.now() - started);
        if (found || Date.now() - started >= timeoutMs) finish(found || null);
        else timer = setTimeout(tick, stepMs);
      };
      tick();
    });
  }

  // Transmissão ao vivo: duração infinita, ou o player do YouTube marcado como
  // ao vivo (lá a duração é a janela de DVR e vai crescendo).
  const LIVE_EDGE_SECONDS = 12;
  // Uma vez ao vivo, continua ao vivo até trocar de vídeo: no YouTube o botão
  // "AO VIVO" fica desativado quando já está no ao vivo, e antes isso fazia o
  // botão da janela sumir logo depois do clique.
  const liveVideos = new WeakMap();
  let playerLive = null; // { live, at } vindo do player do YouTube (yt-volume.js)
  function isLiveStream(video) {
    // 1º: o próprio player do YouTube diz se é live.
    if (SITE === 'youtube' && playerLive?.key === mediaKey() && Date.now() - playerLive.at < 5000) return playerLive.live;
    // Chave do vídeo atual: o YouTube reaproveita o mesmo <video> ao trocar de
    // vídeo, então entra também o endereço da página.
    const key = `${video.currentSrc || video.src || ''}|${location.pathname}${location.search}`;
    if (liveVideos.get(video) === key) return true;
    let live = false;
    if (!Number.isFinite(video.duration)) live = video.duration === Infinity || video.seekable?.length > 0;
    else if (SITE === 'youtube') {
      // O contador de tempo do YouTube ganha a marca "ytp-live" só em live.
      // (O botão AO VIVO dele existe escondido em todo vídeo normal.)
      live = !!document.querySelector('#movie_player .ytp-time-display.ytp-live');
    }
    if (live) liveVideos.set(video, key);
    else liveVideos.delete(video);
    return live;
  }
  function timelineRange(video, live) {
    if (live && SITE === 'youtube') {
      // Em lives longas o fim de seekable pode estar à frente da transmissão.
      // A barra do YouTube conta segundos desde outra origem. Só a diferença
      // entre as posições pode ser aplicada ao relógio do <video>.
      const bar = document.querySelector('#movie_player .ytp-progress-bar[aria-valuenow]');
      if (bar) {
        const read = (key) => Number(bar.getAttribute('aria-value' + key)?.trim() || NaN);
        const min = read('min');
        const max = read('max');
        // Com os controles ocultos o YouTube pode congelar aria-valuenow.
        // Só use o relógio recente da API quando estiver na escala do DVR.
        const position = freshPlayerClock() ? playerClock.current : NaN;
        const now = position >= min && position <= max + LIVE_EDGE_SECONDS
          ? Math.min(position, max) : read('now');
        if (Number.isFinite(min) && Number.isFinite(max) && max > min && now >= min && now <= max) {
          return { start: video.currentTime - (now - min), total: max - min };
        }
      }
    }
    const ranges = live && video.seekable;
    if (ranges?.length) {
      const i = ranges.length - 1;
      const start = ranges.start(i);
      return { start, total: ranges.end(i) - start };
    }
    return { start: 0, total: video.duration };
  }
  function goLive(video) {
    // O botão do próprio YouTube já sabe o ponto certo do ao vivo.
    const badge = SITE === 'youtube' ? document.querySelector('#movie_player .ytp-live-badge') : null;
    if (badge && !badge.disabled) {
      badge.click();
      return;
    }
    const { start, total } = timelineRange(video, true);
    const edge = start + total;
    if (Number.isFinite(edge)) seekTo(video, Math.max(0, edge - 2));
    if (video.paused) video.play().catch(() => {});
  }

  // Vídeo que está na janela flutuante agora (ele sai da página, então a
  // busca normal não o encontra).
  let floatingVideo = null;

  function buildVideoWindow(pipWindow, video) {
    const doc = preparePipDocument(pipWindow, 'fm-video');
    const wasPlaying = !video.paused;

    // Guarda o lugar exato do vídeo para devolvê-lo ao fechar a janela
    // (ou ao trocar de vídeo no feed).
    const stage = el(doc, 'div', 'fm-stage');
    let placeholder = null;
    let originalParent = null;

    // TikTok: o player do site reinicia o <video> quando ele sai da página e
    // a janela ficava preta. Lá a janela mostra um "espelho" do vídeo
    // (captureStream) e o original continua no lugar dele.
    let mirror = null;
    let mirrorAudio = false; // Firefox: o som passa a sair pelo espelho
    const mirrorOf = (v) => {
      if (!IS_TIKTOK) return null;
      const capture = v.captureStream || v.mozCaptureStream;
      if (typeof capture !== 'function') return null;
      try {
        return { stream: capture.call(v), firefox: !v.captureStream };
      } catch {
        return null;
      }
    };
    const syncMirrorAudio = () => {
      if (!mirror || !mirrorAudio) return;
      mirror.volume = video.volume;
      mirror.muted = video.muted;
    };

    const park = (v) => {
      const captured = mirrorOf(v);
      if (captured) {
        if (!mirror) {
          mirror = el(doc, 'video', 'fm-mirror');
          mirror.autoplay = true;
          mirror.playsInline = true;
          stage.append(mirror);
        }
        mirrorAudio = captured.firefox;
        mirror.muted = !mirrorAudio;
        stopMirror();
        mirror.srcObject = captured.stream;
        syncMirrorAudio();
        mirror.play?.()?.catch?.(() => {});
        placeholder = null;
        originalParent = v.parentNode;
        return;
      }
      // Sem espelho (navegador ou vídeo não deixam): move o vídeo de vez.
      if (mirror) {
        stopMirror();
        mirror.remove();
        mirror = null;
      }
      placeholder = document.createComment('floatmini-video');
      originalParent = v.parentNode;
      originalParent.insertBefore(placeholder, v);
      stage.append(v);
    };
    const stopMirror = () => {
      const stream = mirror?.srcObject;
      if (!stream) return;
      mirror.srcObject = null;
      for (const t of stream.getTracks?.() || []) t.stop();
    };
    // Firefox: mozCaptureStream() desvia o som do <video> original para o
    // espelho e não devolve ao parar. Ao fechar a janela, religa a saída de
    // áudio do original (muted off/on, volume de novo, e play se estava tocando).
    const restoreOriginalAudio = (v, wasPlaying) => {
      if (!mirrorAudio) return;
      try {
        const { volume, muted } = v;
        v.muted = !muted;
        v.muted = muted;
        v.volume = volume;
        if (wasPlaying && !v.paused) {
          v.pause();
          v.play().catch(() => {});
        }
      } catch {
        /* melhor esforço */
      }
    };
    const unpark = (v) => {
      if (mirror) return true; // o original nunca saiu da página
      if (!stage.contains(v)) return true; // já está de volta na página
      let placed = true;
      if (placeholder?.isConnected) placeholder.replaceWith(v);
      else if (originalParent?.isConnected) originalParent.append(v);
      else placed = false;
      placeholder = null;
      return placed;
    };
    park(video);

    const bottom = el(doc, 'div', 'fm-overlay-bottom');
    // Tamanho da legenda (A− / A+), lembrado por site.
    const captionScale = () => Number(settings.captionScale?.[host]) || 1;
    const setCaptionScale = (value) => {
      const next = Math.round(Math.min(1.9, Math.max(0.7, value)) * 100) / 100;
      settings.captionScale = { ...settings.captionScale, [host]: next };
      try {
        chrome.storage.local.set({ captionScale: settings.captionScale });
      } catch {
        /* ignora */
      }
      doc.body.style.setProperty('--fm-cap', String(next));
    };
    const captionSmaller = makeButton(doc, 'A−', L('Legenda menor'), () => setCaptionScale(captionScale() - 0.15));
    const captionBigger = makeButton(doc, 'A+', L('Legenda maior'), () => setCaptionScale(captionScale() + 0.15));
    captionSmaller.classList.add('fm-cc');
    captionSmaller.style.marginLeft = 'auto';
    captionBigger.classList.add('fm-cc');
    doc.body.style.setProperty('--fm-cap', String(captionScale()));
    const playBtn = makeButton(doc, '', L('Play/Pausar (espaço)'), () => (video.paused ? video.play() : video.pause()));
    playBtn.classList.add('fm-primary');
    const speedBtn = makeButton(doc, '', L('Velocidade'), () => {
      const index = SPEEDS.indexOf(video.playbackRate);
      video.playbackRate = SPEEDS[(index + 1) % SPEEDS.length];
    });
    const volume = buildVolumeControl(doc, () => volumeTarget(video));
    speedBtn.classList.add('fm-speed');
    const back = makeButton(doc, '', L('Voltar 10 segundos (←)'), () => seekBy(video, -10));
    setIcon(doc, back, 'rewind');
    const fwd = makeButton(doc, '', L('Avançar 10 segundos (→)'), () => seekBy(video, 10));
    setIcon(doc, fwd, 'forward');
    bottom.append(
      playBtn,
      back,
      fwd,
      speedBtn,
      volume.node,
      captionSmaller,
      captionBigger
    );

    // Linha do tempo. Em transmissão ao vivo, o tempo total vira o botão
    // "AO VIVO" (como no YouTube): vermelho no ao vivo, cinza quando atrasado;
    // clicar volta para o ao vivo.
    const timeline = el(doc, 'div', 'fm-timeline');
    const timeNow = el(doc, 'span', 'fm-time', '0:00');
    const timeTotal = el(doc, 'span', 'fm-time fm-total', '0:00');
    const scrub = el(doc, 'input');
    scrub.type = 'range';
    scrub.min = '0';
    scrub.max = '1000';
    scrub.step = '1';
    scrub.value = '0';
    scrub.title = L('Clique ou arraste para mudar o tempo');
    scrub.setAttribute('aria-label', L('Tempo do vídeo'));
    const liveBtn = el(doc, 'button', 'fm-live');
    liveBtn.type = 'button';
    liveBtn.append(el(doc, 'span', 'fm-live-dot'), el(doc, 'span', '', L('AO VIVO')));
    liveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      goLive(video);
      setTimeout(() => renderTime(video.currentTime), 300);
    });
    timeline.append(timeNow, scrub, timeTotal, liveBtn);
    let scrubbing = null;
    const renderTime = (current) => {
      const live = isLiveStream(video);
      const { start, total } = scrubbing || timelineRange(video, live);
      const finite = Number.isFinite(total) && total > 0;
      timeline.hidden = !live && !finite;
      timeline.classList.toggle('fm-is-live', live);
      if (live) {
        const behind = finite ? Math.max(0, start + total - current) : 0;
        const atEdge = behind < LIVE_EDGE_SECONDS;
        liveBtn.classList.toggle('fm-behind', !atEdge);
        liveBtn.title = atEdge ? L('AO VIVO') : L('Voltar para o ao vivo');
        timeNow.textContent = atEdge ? '' : `-${formatClock(behind)}`;
        scrub.hidden = !finite;
        if (!finite) return;
      } else {
        scrub.hidden = false;
        timeNow.textContent = formatClock(current);
        timeTotal.textContent = formatClock(total);
      }
      const pct = Math.min(100, Math.max(0, ((current - start) / total) * 100));
      scrub.style.setProperty('--fm-pct', `${pct}%`);
      if (!scrubbing) scrub.value = String(Math.round(pct * 10));
    };
    scrub.addEventListener('input', () => {
      // A barra do site pode demorar a refletir cada busca durante o arrasto.
      const range = scrubbing || timelineRange(video, isLiveStream(video));
      const { start, total } = range;
      if (!Number.isFinite(total) || total <= 0) return;
      scrubbing = range;
      const target = start + (Number(scrub.value) / 1000) * total;
      renderTime(target);
      seekTo(video, target);
    });
    scrub.addEventListener('change', () => {
      scrubbing = null;
      renderTime(video.currentTime);
    });
    let switching = false; // trocando de vídeo no feed
    let closed = false; // janela fechada
    const lifetime = new AbortController();
    let tapTimer = null;
    let lastTap = 0;
    let lastTime = 0;
    let autoAdvanceAfter = 0;
    const onTime = () => {
      if (closed) return;
      const t = video.currentTime;
      const d = video.duration;
      renderTime(t);
      if (isFeedPage() && d > 0) {
        feedLineFill.style.width = `${Math.min(100, (t / d) * 100)}%`;
        // Auto-avançar: no fim do vídeo (ou quando ele recomeça sozinho, já
        // que TikTok/Reels repetem o vídeo) vai para o próximo.
        const nearEnd = t >= d - 0.3;
        const wrapped = lastTime > d - 1.5 && t < lastTime - 1;
        if (settings.feedAutoAdvance && (nearEnd || wrapped) && !switching && Date.now() > autoAdvanceAfter) {
          autoAdvanceAfter = Date.now() + 3000;
          switchFeed(1);
        }
      }
      lastTime = t;
    };

    const captions = el(doc, 'div', 'fm-captions');
    // Streaming: título do episódio, discreto em cima, junto com os controles.
    const titleBox = el(doc, 'div', 'fm-title');
    const STREAMING = SITE === 'netflix' || SITE === 'other';
    doc.body.classList.toggle('fm-streaming', STREAMING);
    const readTitle = () => {
      const netflix = $('[data-uia="video-title"]');
      if (netflix) return [...netflix.children].map((c) => nodeText(c)).filter(Boolean).join(' · ') || nodeText(netflix);
      const meta = navigator.mediaSession?.metadata;
      if (meta?.title) return meta.artist ? `${meta.title} · ${meta.artist}` : meta.title;
      return cleanTitle(document.title);
    };
    const readNearby = createNearbyCaptionReader();
    let tick = 0;
    const captionTimer = setInterval(() => {
      const text = readSiteCaptions(video, placeholder || originalParent, readNearby);
      if (captions.textContent !== text) captions.textContent = text;
      if (text) doc.body.classList.add('fm-has-cc');
      if (++tick % 3) return; // o resto, a cada ~600 ms
      if (STREAMING && !isFeedPage()) {
        const title = readTitle();
        if (titleBox.textContent !== title) titleBox.textContent = title;
      }
      const previousNode = siteAction?.node;
      siteAction = Date.now() < siteActionPausedUntil ? null : findSiteAction(video);
      siteActionBtn.hidden = !siteAction;
      if (siteAction) {
        siteActionBtn.textContent = `${siteAction.label} ›`;
        if (siteAction.node !== previousNode) copySiteStyle(siteActionBtn, siteAction.node);
      }
      followNewEpisode();
    }, 200);

    // Feed (Shorts, TikTok, Reels): só anterior/próximo na lateral.
    const feedNav = el(doc, 'div', 'fm-feed-nav');
    const upBtn = makeButton(doc, '', L('Vídeo anterior (↑)'), () => switchFeed(-1));
    setIcon(doc, upBtn, 'up');
    const downBtn = makeButton(doc, '', L('Próximo vídeo (↓)'), () => switchFeed(1));
    setIcon(doc, downBtn, 'down');
    feedNav.append(upBtn, downBtn);

    // Feed: linha fina de progresso embaixo.
    const feedLine = el(doc, 'div', 'fm-feed-line');
    const feedLineFill = el(doc, 'div');
    feedLine.append(feedLineFill);

    // Streaming: "Pular abertura" / "Próximo episódio" do próprio site.
    const siteActionBtn = el(doc, 'button', 'fm-site-action');
    siteActionBtn.type = 'button';
    siteActionBtn.hidden = true;
    let siteAction = null;
    let siteActionPausedUntil = 0;
    siteActionBtn.addEventListener('click', () => {
      if (!siteAction?.node?.isConnected) return;
      siteAction.node.click();
      siteActionBtn.hidden = true;
      siteActionPausedUntil = Date.now() + 1500;
    });

    // Título só nos streamings: no YouTube a janela fica limpa.
    doc.body.append(stage, el(doc, 'div', 'fm-shade'), ...(STREAMING ? [el(doc, 'div', 'fm-topshade'), titleBox] : []), captions, timeline, bottom, feedNav, feedLine, siteActionBtn);

    // Controles visíveis enquanto o mouse mexe (ou com o vídeo pausado).
    let idleTimer = null;
    const IDLE_MS = 2000;
    const showControls = () => {
      doc.body.classList.add('fm-active');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        const busy = bottom.matches(':hover') || timeline.matches(':hover') || feedNav.matches(':hover') || scrubbing;
        if (!video.paused && !busy && !bottom.contains(doc.activeElement)) {
          doc.body.classList.remove('fm-active');
        }
      }, IDLE_MS);
    };
    ['mousemove', 'pointerdown', 'keydown'].forEach((type) => doc.addEventListener(type, showControls));
    doc.addEventListener('mouseleave', () => {
      if (!video.paused) doc.body.classList.remove('fm-active');
    });
    showControls();

    const refresh = () => {
      doc.title = cleanTitle(document.title);
      if (video.paused) doc.body.classList.add('fm-active');
      setIcon(doc, playBtn, video.paused ? 'play' : 'pause');
      playBtn.title = video.paused ? L('Play (espaço)') : L('Pausar (espaço)');
      speedBtn.textContent = `${video.playbackRate}x`;
      doc.body.classList.toggle('fm-feed', isFeedPage());
      syncMirrorAudio();
      volume.refresh();
      onTime();
    };
    const mediaEvents = ['play', 'pause', 'ratechange', 'volumechange', 'durationchange'];
    const bind = (v) => {
      mediaEvents.forEach((type) => v.addEventListener(type, refresh));
      v.addEventListener('timeupdate', onTime);
    };
    const unbind = (v) => {
      mediaEvents.forEach((type) => v.removeEventListener(type, refresh));
      v.removeEventListener('timeupdate', onTime);
    };
    bind(video);
    refresh();
    const timer = setInterval(refresh, 1000);

    // Feed (Shorts, TikTok, Reels): devolve o vídeo atual para a página, vai
    // para o anterior/próximo e traz o novo vídeo para a janela.
    async function switchFeed(dir) {
      if (closed || switching) return;
      switching = true;
      clearTimeout(tapTimer);
      lastTap = 0;
      const old = video;
      const oldSrc = old.currentSrc;
      const wasPaused = old.paused;
      const { muted, volume: level } = old;
      unbind(old);
      if (!unpark(old)) old.remove();
      moveFeed(dir, old);
      const next = await waitFor((elapsed) => {
        const v = findFeedVideo();
        const changed = v && (v !== old || (v.currentSrc && v.currentSrc !== oldSrc));
        // Normalmente o site já dá play no novo vídeo; se não der, aceita o
        // novo vídeo da tela depois de um tempinho e a janela dá o play.
        return changed && (!v.paused || elapsed > 1500) ? v : null;
      }, 4000, lifetime.signal);
      switching = false;
      // A janela fechou enquanto o site trocava de vídeo: fica tudo na página.
      if (closed) return;
      const target = next || old;
      if (!target.isConnected || target.ownerDocument !== document) {
        pipWindow.close();
        return;
      }
      if (target !== old && !old.paused) old.pause();
      adopt(target, { muted, level, autoplay: !!next || !wasPaused });
    }

    // Traz um vídeo da página para a janela, com o mesmo volume.
    function adopt(target, { muted, level, autoplay = true }) {
      video = target;
      park(target);
      bind(target);
      target.volume = level;
      target.muted = muted;
      lastTime = target.currentTime;
      if (autoplay && target.paused) {
        target.play().catch((err) => {
          if (closed || switching || video !== target || err?.name !== 'NotAllowedError') return;
          target.muted = true;
          target.play().catch(() => {});
        });
      }
      refresh();
    }

    // Mesmo no fim do episódio, só o player original pode fornecer o próximo.
    // Uma prévia em outra região da página não deve herdar o som do filme.
    function followNewEpisode() {
      if (closed || switching || isFeedPage() || (SITE !== 'other' && SITE !== 'netflix')) return;
      if (!video.paused && !video.ended) return;
      const area = placeholder?.parentElement || originalParent;
      if (!area?.isConnected || area === document.body || area === document.documentElement) return;
      const next = [...area.children].find(
        (v) => v.localName === 'video' && v !== video && !v.paused && v.duration > 30
      );
      if (!next) return;
      const old = video;
      const { muted, volume: level } = old;
      unbind(old);
      if (!unpark(old)) old.remove();
      adopt(next, { muted, level });
    }

    doc.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        video.paused ? video.play() : video.pause();
      } else if (e.code === 'ArrowLeft') {
        // preventDefault: com o foco no volume/linha do tempo, a seta mexeria
        // também no controle deslizante.
        e.preventDefault();
        seekBy(video, -10);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekBy(video, 10);
      } else if ((e.code === 'ArrowDown' || e.code === 'PageDown') && isFeedPage()) {
        // No feed as setas passam de vídeo, como no próprio site.
        e.preventDefault();
        switchFeed(1);
      } else if ((e.code === 'ArrowUp' || e.code === 'PageUp') && isFeedPage()) {
        e.preventDefault();
        switchFeed(-1);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        volume.step(0.05);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        volume.step(-0.05);
      } else if (e.code === 'KeyM') {
        volume.toggleMute();
      }
    });

    // No feed (Shorts, TikTok, Reels) passa de vídeo rolando ou arrastando
    // na janela, como no celular. Fora dos controles.
    const onControls = (target) => target instanceof pipWindow.Element && !!target.closest('.fm-overlay-bottom, .fm-timeline, .fm-feed-nav');
    let wheelSum = 0;
    let wheelLock = 0;
    doc.addEventListener(
      'wheel',
      (e) => {
        if (!isFeedPage() || onControls(e.target)) return;
        e.preventDefault();
        if (Date.now() < wheelLock) return;
        wheelSum += e.deltaY;
        if (Math.abs(wheelSum) >= 60) {
          const dir = wheelSum > 0 ? 1 : -1;
          wheelSum = 0;
          wheelLock = Date.now() + 800; // um vídeo por gesto
          switchFeed(dir);
        }
      },
      { passive: false }
    );
    let swipe = null;
    doc.addEventListener('pointerdown', (e) => {
      swipe = isFeedPage() && !onControls(e.target) ? { x: e.clientX, y: e.clientY } : null;
    });
    doc.addEventListener('pointerup', (e) => {
      if (!swipe) return;
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dy) >= 80 && Math.abs(dy) > Math.abs(dx) * 1.5) switchFeed(dy < 0 ? 1 : -1);
      else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
        // Um clique pausa; dois cliques curtem (espera um pouco para saber qual foi).
        clearTimeout(tapTimer);
        if (Date.now() - lastTap < 300) {
          lastTap = 0;
          likeCurrent();
        } else {
          lastTap = Date.now();
          tapTimer = setTimeout(() => (video.paused ? video.play() : video.pause()), 300);
        }
      }
    });
    // Curtir pelo próprio botão do site (só curte, nunca descurte).
    function likeCurrent() {
      const btn = findLikeButton(mirror ? video : placeholder || originalParent);
      if (btn) btn.click();
      const heart = el(doc, 'div', 'fm-heart', '♥');
      doc.body.append(heart);
      setTimeout(() => heart.remove(), 800);
    }

    if (wasPlaying && video.paused) video.play().catch(() => {});

    floatingVideo = () => video;
    pipWindow.addEventListener('pagehide', () => {
      closed = true;
      lifetime.abort();
      floatingVideo = null;
      clearInterval(timer);
      clearInterval(captionTimer);
      clearTimeout(idleTimer);
      clearTimeout(tapTimer);
      releaseSiteVolume();
      unbind(video);
      const playing = !video.paused;
      unpark(video);
      stopMirror();
      restoreOriginalAudio(video, playing);
      if (playing && video.paused) video.play().catch(() => {});
    });
  }

  const ICON_PATHS = {
    play: 'M8 5v14l11-7z',
    pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
    rewind: 'M11 18V6l-8.5 6 8.5 6zm.5-6 8.5 6V6l-8.5 6z',
    forward: 'M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z',
    previous: 'M6 6h2v12H6zm3.5 6 8.5 6V6z',
    up: 'M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z',
    down: 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
    next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
    shuffle:
      'M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
    repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
    repeatOne: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
    volumeUp:
      'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
    volumeDown: 'M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z',
    volumeOff:
      'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z'
  };

  // No YouTube/YT Music o player reaplica o volume dele. Avisa o yt-volume.js
  // (mundo da página), que usa a API do player para o valor ficar.
  // Ao fechar a janela flutuante, o volume volta a ser só do site.
  function releaseSiteVolume() {
    if (SITE !== 'youtube' && SITE !== 'youtube-music') return;
    document.dispatchEvent(new CustomEvent('floatmini:volume', { detail: JSON.stringify({ release: true }) }));
    setFloatActive(false);
  }

  // Avisa a ponte do player (yt-volume.js) que a janela abriu/fechou: ela só
  // informa volume e tempo enquanto a janela está aberta.
  function setFloatActive(open) {
    if (SITE !== 'youtube' && SITE !== 'youtube-music') return;
    document.dispatchEvent(new CustomEvent('floatmini:active', { detail: String(open) }));
  }

  function syncSiteVolume(media) {
    if (SITE !== 'youtube' && SITE !== 'youtube-music') return;
    const detail = JSON.stringify({ volume: media.volume, muted: media.muted });
    document.dispatchEvent(new CustomEvent('floatmini:volume', { detail }));
  }

  // Volume do player do YouTube/YT Music (o que a pessoa vê no site). O
  // <video> fica mais baixo por causa da normalização de volume do YouTube,
  // então o controle da janela segue o player, não o <video>.
  let playerVolume = null; // { volume, muted, at }
  let playerClock = null; // { current, total, at } — tempo pela API do player
  const mediaKey = () => location.pathname + location.search;
  const freshPlayerClock = () => playerClock?.key === mediaKey() && Date.now() - playerClock.at < 2500;
  document.addEventListener('floatmini:volume-state', (event) => {
    if (SITE !== 'youtube' && SITE !== 'youtube-music') return;
    try {
      const state = JSON.parse(event.detail);
      if (!Number.isFinite(state?.percent) || typeof state.muted !== 'boolean') return;
      playerVolume = { volume: Math.min(1, Math.max(0, state.percent / 100)), muted: !!state.muted, at: Date.now() };
      const key = mediaKey();
      playerClock = Number.isFinite(state.current) && Number.isFinite(state.total) && state.total > 0
        ? { current: state.current, total: state.total, at: Date.now(), key } : null;
      playerLive = typeof state.live === 'boolean' ? { live: state.live, at: Date.now(), key } : null;
    } catch {
      /* ignora */
    }
  });
  const freshPlayerVolume = () =>
    (SITE === 'youtube' || SITE === 'youtube-music') && playerVolume && Date.now() - playerVolume.at < 5000 ? playerVolume : null;

  function sendPlayerVolume(volume, muted) {
    playerVolume = { volume, muted, at: Date.now() };
    document.dispatchEvent(new CustomEvent('floatmini:volume', { detail: JSON.stringify({ volume, muted }) }));
  }

  // Volume: no YouTube/YT Music mexe direto no elemento de mídia; no Spotify
  // (sem elemento acessível) usa o controle de volume do próprio site.
  function volumeTarget(video) {
    const media = video || (SITE === 'spotify' ? null : findMainVideo());
    if (media && freshPlayerVolume()) {
      return {
        get: () => {
          const state = freshPlayerVolume() || { volume: media.volume, muted: media.muted };
          return { volume: state.volume, muted: state.muted || state.volume === 0 };
        },
        set: (v) => {
          const volume = Math.min(1, Math.max(0, v));
          sendPlayerVolume(volume, volume <= 0);
        },
        toggleMute: () => {
          const state = freshPlayerVolume() || { volume: media.volume, muted: media.muted };
          if (state.muted || state.volume === 0) sendPlayerVolume(state.volume || 0.5, false);
          else sendPlayerVolume(state.volume, true);
        }
      };
    }
    if (media) {
      return {
        get: () => ({ volume: media.volume, muted: media.muted || media.volume === 0 }),
        set: (v) => {
          media.volume = Math.min(1, Math.max(0, v));
          media.muted = v <= 0;
          syncSiteVolume(media);
        },
        toggleMute: () => {
          if (media.muted || media.volume === 0) {
            media.muted = false;
            if (media.volume === 0) media.volume = 0.5;
          } else {
            media.muted = true;
          }
          syncSiteVolume(media);
        }
      };
    }
    if (SITE === 'spotify') {
      const slider = () => $('[data-testid="volume-bar"] input[type="range"]');
      const muteBtn = () => $('[data-testid="volume-bar-toggle-mute-button"]');
      const range = (input) => {
        const min = Number(input.min || 0);
        const max = Number(input.max || 1);
        return { min, max: max > min ? max : min + 1 };
      };
      return {
        get: () => {
          const input = slider();
          if (!input) return null;
          const { min, max } = range(input);
          const volume = (Number(input.value) - min) / (max - min);
          return { volume, muted: volume === 0 };
        },
        set: (v) => {
          const input = slider();
          if (!input) return;
          const { min, max } = range(input);
          // Campo controlado pelo React: usa o setter nativo e avisa com 'input'.
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(input, String(min + Math.min(1, Math.max(0, v)) * (max - min)));
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
        },
        toggleMute: () => muteBtn()?.click()
      };
    }
    return null;
  }

  function buildVolumeControl(doc, getTarget) {
    const wrap = el(doc, 'div', 'fm-volume');
    const muteBtn = makeButton(doc, '', L('Mudo (M)'), () => {
      getTarget()?.toggleMute();
      dragUntil = 0;
      setTimeout(refresh, 50);
    });
    const slider = doc.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.title = L('Volume (↑ ↓)');
    slider.setAttribute('aria-label', L('Volume'));
    // Enquanto a pessoa arrasta, o controle não é sobrescrito pelo volume do site.
    // (Antes usava o foco: depois de mexer, o foco ficava no controle e a bolinha
    // parava de acompanhar o volume real, enquanto o preenchimento seguia o site.)
    let dragUntil = 0;
    const holdDrag = (ms) => (dragUntil = Date.now() + ms);
    slider.addEventListener('pointerdown', () => holdDrag(60000));
    const release = () => holdDrag(800);
    slider.addEventListener('pointerup', release);
    slider.addEventListener('pointercancel', release);
    slider.addEventListener('input', () => {
      if (dragUntil < Date.now() + 800) holdDrag(800); // teclado/roda do mouse
      getTarget()?.set(Number(slider.value) / 100);
      paint(Number(slider.value), Number(slider.value) === 0);
    });
    wrap.append(muteBtn, slider);

    const paint = (percent, muted) => {
      slider.style.setProperty('--fm-fill', `${muted ? 0 : percent}%`);
      const icon = muted || percent === 0 ? 'volumeOff' : percent < 50 ? 'volumeDown' : 'volumeUp';
      setIcon(doc, muteBtn, icon);
      muteBtn.title = muted ? L('Ativar som (M)') : L('Mudo (M)');
    };
    const refresh = () => {
      const state = getTarget()?.get();
      wrap.style.display = state ? '' : 'none';
      if (!state) return;
      if (Date.now() < dragUntil) return;
      const percent = Math.round(state.volume * 100);
      slider.value = String(state.muted ? 0 : percent);
      // Bolinha e preenchimento sempre do mesmo valor.
      paint(Number(slider.value), state.muted);
    };
    const step = (delta) => {
      const t = getTarget();
      const state = t?.get();
      if (!state) return;
      t.set((state.muted ? 0 : state.volume) + delta);
      dragUntil = 0;
      refresh();
    };
    return { node: wrap, refresh, step, toggleMute: () => muteBtn.click() };
  }

  function setIcon(doc, button, name) {
    if (button.dataset.icon === name) return;
    button.dataset.icon = name;
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ICON_PATHS[name]);
    svg.append(path);
    button.replaceChildren(svg);
  }

  const UP_NEXT_LAST_SECONDS = 15;

  function buildMusicWidget(pipWindow) {
    const cfg = SITE_CONTROLS[SITE];
    const doc = preparePipDocument(pipWindow, 'fm-music');

    const full = el(doc, 'div', 'fm-full');
    const art = el(doc, 'div', 'fm-art');
    const artBg = el(doc, 'div', 'fm-art-bg');
    const cover = el(doc, 'img', 'fm-cover');
    cover.alt = '';
    const artControls = el(doc, 'div', 'fm-art-controls');
    art.append(artBg, cover, artControls);

    const progress = el(doc, 'div', 'fm-progress');
    const bar = el(doc, 'div', 'fm-bar');
    progress.append(bar);
    // Área clicável maior que a barra: clicar ou arrastar muda o tempo da música.
    const seekArea = el(doc, 'div', 'fm-seek');
    seekArea.append(progress);
    seekArea.title = L('Clique ou arraste para mudar o tempo');
    let seeking = false;
    const seekTo = (event) => {
      const rect = progress.getBoundingClientRect();
      if (!rect.width || typeof cfg.seek !== 'function') return;
      const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      bar.style.width = `${fraction * 100}%`;
      cfg.seek(fraction);
    };
    seekArea.addEventListener('pointerdown', (e) => {
      seeking = true;
      try {
        seekArea.setPointerCapture(e.pointerId);
      } catch {
        /* sem captura: o arraste funciona só dentro da barra */
      }
      seekTo(e);
    });
    seekArea.addEventListener('pointermove', (e) => seeking && seekTo(e));
    const endSeek = () => {
      seeking = false;
    };
    seekArea.addEventListener('pointerup', endSeek);
    seekArea.addEventListener('pointercancel', endSeek);
    const times = el(doc, 'div', 'fm-times');
    const timeNow = el(doc, 'span', 'fm-time', '');
    const timeTotal = el(doc, 'span', 'fm-time', '');
    times.append(timeNow, timeTotal);

    const meta = el(doc, 'div', 'fm-meta');
    const track = el(doc, 'div', 'fm-track');
    const artist = el(doc, 'div', 'fm-artist');
    // "A seguir" aparece só nos últimos segundos da música.
    const upNext = el(doc, 'div', 'fm-upnext');
    meta.append(track, artist, upNext);
    full.append(art, seekArea, times, meta);

    const volume = buildVolumeControl(doc, () => volumeTarget(null));
    const togglePlay = () => {
      if (!siteAction('play')) {
        const v = findMainVideo();
        if (v) v.paused ? v.play() : v.pause();
      }
      setTimeout(refresh, 150);
    };
    const prevBtn = makeButton(doc, '', L('Anterior'), () => siteAction('prev'));
    setIcon(doc, prevBtn, 'previous');
    const nextBtn = makeButton(doc, '', L('Próxima'), () => siteAction('next'));
    setIcon(doc, nextBtn, 'next');
    const playBtn = makeButton(doc, '', L('Play/Pausar'), togglePlay);
    playBtn.classList.add('fm-primary');
    // Quando o site não expõe o estado, acompanhamos os cliques feitos aqui.
    const local = { shuffle: false, repeat: 'off' };
    const REPEAT_CYCLE = { off: 'all', all: 'one', one: 'off' };

    const shuffleBtn = makeButton(doc, '', L('Ordem aleatória'), () => {
      const before = cfg.state?.();
      if (siteAction('shuffle') && before?.shuffle == null) local.shuffle = !local.shuffle;
      setTimeout(refresh, 250);
    });
    const repeatBtn = makeButton(doc, '', L('Repetir'), () => {
      const before = cfg.state?.();
      if (siteAction('repeat') && before?.repeat == null) local.repeat = REPEAT_CYCLE[local.repeat];
      setTimeout(refresh, 250);
    });
    shuffleBtn.classList.add('fm-toggle');
    repeatBtn.classList.add('fm-toggle');
    artControls.append(volume.node, shuffleBtn, prevBtn, playBtn, nextBtn, repeatBtn);

    // Janela baixa: capa pequena, nome, play redondo e próxima.
    const mini = el(doc, 'div', 'fm-mini');
    const miniCover = el(doc, 'img', 'fm-mini-cover');
    miniCover.alt = '';
    const miniMeta = el(doc, 'div', 'fm-mini-meta');
    const miniTrack = el(doc, 'div', 'fm-track fm-mini-track');
    const miniArtist = el(doc, 'div', 'fm-artist fm-mini-artist');
    miniMeta.append(miniTrack, miniArtist);
    const miniPlay = makeButton(doc, '', L('Play/Pausar'), togglePlay);
    miniPlay.classList.add('fm-primary', 'fm-mini-play');
    const miniNext = makeButton(doc, '', L('Próxima'), () => siteAction('next'));
    miniNext.classList.add('fm-mini-next');
    setIcon(doc, miniNext, 'next');
    mini.append(miniCover, miniMeta, miniPlay, miniNext);

    const renderToggles = () => {
      const state = cfg.state?.() || {};
      const shuffleOn = state.shuffle ?? local.shuffle;
      const repeatMode = state.repeat ?? local.repeat;
      if (state.shuffle != null) local.shuffle = state.shuffle;
      if (state.repeat != null) local.repeat = state.repeat;

      shuffleBtn.classList.toggle('fm-on', shuffleOn);
      shuffleBtn.title = shuffleOn ? L('Ordem aleatória: ligada') : L('Ordem aleatória: desligada');
      shuffleBtn.setAttribute('aria-pressed', String(shuffleOn));
      setIcon(doc, shuffleBtn, 'shuffle');

      repeatBtn.classList.toggle('fm-on', repeatMode !== 'off');
      repeatBtn.title = { off: L('Repetir: desligado'), all: L('Repetir: todas'), one: L('Repetir: só esta música') }[repeatMode];
      repeatBtn.dataset.mode = repeatMode;
      setIcon(doc, repeatBtn, repeatMode === 'one' ? 'repeatOne' : 'repeat');
    };

    doc.body.append(full, mini);

    const refresh = () => {
      const root = cfg.root();
      const session = mediaSessionInfo();
      track.textContent = (session?.title || cfg.title(root) || cleanTitle(document.title)).trim();
      artist.textContent = (session?.artist || cfg.artist(root) || '').trim();
      const src = session?.cover || cfg.cover(root);
      if (!src) {
        artBg.style.backgroundImage = '';
        cover.removeAttribute('src');
        miniCover.removeAttribute('src');
      } else if (cover.getAttribute('src') !== src) {
        cover.src = src;
        miniCover.src = src;
        artBg.style.backgroundImage = `url("${String(src).replace(/["\\]/g, '')}")`;
      }
      cover.style.visibility = src ? 'visible' : 'hidden';
      miniCover.style.visibility = src ? 'visible' : 'hidden';
      const playing = cfg.isPlaying();
      setIcon(doc, playBtn, playing ? 'pause' : 'play');
      setIcon(doc, miniPlay, playing ? 'pause' : 'play');
      doc.body.classList.toggle('fm-paused', !playing);
      const p = cfg.progress();
      const known = p && p.total > 0;
      const pct = known ? Math.min(100, (p.current / p.total) * 100) : 0;
      if (!seeking) bar.style.width = `${pct}%`;
      timeNow.textContent = known ? formatClock(p.current) : '';
      timeTotal.textContent = known ? formatClock(p.total) : '';
      const ending = known && p.total - p.current <= UP_NEXT_LAST_SECONDS && p.current > 0;
      const next = ending ? cfg.upNext?.() : null;
      upNext.textContent = next ? `${L('A seguir: ')}${next.title}${next.artist ? ` · ${next.artist}` : ''}` : '';
      artist.hidden = !!next;
      miniTrack.textContent = track.textContent;
      miniArtist.textContent = next ? upNext.textContent : artist.textContent;
      renderToggles();
      volume.refresh();
    };
    refresh();
    const timer = setInterval(refresh, 1000);
    doc.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowUp') {
        e.preventDefault();
        volume.step(0.05);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        volume.step(-0.05);
      } else if (e.code === 'KeyM') {
        volume.toggleMute();
      }
    });
    pipWindow.addEventListener('pagehide', () => {
      clearInterval(timer);
      releaseSiteVolume();
    });
  }

  let opening = false; // pedido de janela em andamento
  async function toggleFloat(preferred = null) {
    if (opening) return 'opening';
    opening = true;
    try {
      return await toggleFloatNow(preferred);
    } finally {
      opening = false;
    }
  }

  async function toggleFloatNow(preferred) {
    const docPip = window.documentPictureInPicture;
    if (docPip?.window) {
      docPip.window.close();
      return 'closed';
    }
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture().catch(() => {});
      return 'closed';
    }

    if (isInstagramProfile()) return 'no_media';
    // Fora dos feeds, o ícone em cima de um vídeo abre aquele vídeo.
    const hovered = preferred?.isConnected && !isFeedPage() ? preferred : null;
    const video = IS_MUSIC_SITE ? null : hovered || findMainVideo();
    if (!IS_MUSIC_SITE && !video) {
      showToast(L('Nenhum vídeo encontrado nesta página.'));
      return 'no_media';
    }

    // O navegador só abre janelas flutuantes logo após um clique ou tecla
    // NA PÁGINA. Pedidos vindos do popup/menu/atalho global não contam.
    if (navigator.userActivation && !navigator.userActivation.isActive) {
      showClickPrompt(preferred);
      return 'needs_click';
    }
    hideClickPrompt();

    if (docPip) {
      let pipWindow;
      try {
        const kind = windowKind();
        const size = IS_MUSIC_SITE ? rememberedSize('music') || MUSIC_WIDGET_SIZE : getVideoPipSize();
        pipWindow = await docPip.requestWindow({ width: size.width, height: size.height });
        if (pipWindow.closed) return 'closed';
        if (!IS_MUSIC_SITE && (!video.isConnected || video.ownerDocument !== document)) {
          pipWindow.close();
          return 'no_media';
        }
        rememberWindowSize(pipWindow, kind);
        enforceMinSize(pipWindow, kind);
        setFloatActive(true);
        if (IS_MUSIC_SITE) buildMusicWidget(pipWindow);
        else buildVideoWindow(pipWindow, video);
        countFloatOpen();
        return 'opened';
      } catch (err) {
        if (pipWindow) {
          releaseSiteVolume();
          if (!pipWindow.closed) pipWindow.close();
        }
        console.warn('[FloatMini] Document Picture-in-Picture falhou:', err);
      }
    }

    // Plano B: Picture-in-Picture clássico (só o vídeo, sem controles extras).
    const fallbackVideo = video || findMainVideo();
    if (fallbackVideo) {
      try {
        await fallbackVideo.requestPictureInPicture();
        return 'opened';
      } catch (err) {
        console.warn('[FloatMini] Picture-in-Picture de vídeo falhou:', err);
      }
    }

    showToast(L('O navegador não permitiu abrir a janela flutuante nesta página.'));
    return 'failed';
  }

  // ---------------------------------------------------------------------------
  // Elementos na página: convite de clique, aviso e botão "Flutuar"
  // ---------------------------------------------------------------------------
  let promptTimer = null;
  let toastTimer = null;

  function hideClickPrompt() {
    clearTimeout(promptTimer);
    document.getElementById('floatmini-prompt')?.remove();
  }

  function showClickPrompt(preferred = null) {
    hideClickPrompt();
    const btn = document.createElement('button');
    btn.id = 'floatmini-prompt';
    btn.type = 'button';
    btn.textContent = L('🗗  Clique aqui para abrir a janela flutuante');
    Object.assign(btn.style, {
      position: 'fixed',
      left: '50%',
      bottom: '40px',
      transform: 'translateX(-50%)',
      zIndex: '2147483647',
      background: '#2563eb',
      color: '#ffffff',
      border: '1px solid #60a5fa',
      borderRadius: '999px',
      padding: '12px 22px',
      font: '600 14px system-ui, -apple-system, sans-serif',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)',
      cursor: 'pointer'
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideClickPrompt();
      toggleFloat(preferred);
    });
    document.documentElement.append(btn);
    promptTimer = setTimeout(hideClickPrompt, 10000);
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    document.getElementById('floatmini-toast')?.remove();
    const toast = document.createElement('div');
    toast.id = 'floatmini-toast';
    toast.textContent = message;
    Object.assign(toast.style, {
      position: 'fixed',
      left: '50%',
      bottom: '40px',
      transform: 'translateX(-50%)',
      zIndex: '2147483647',
      background: 'rgba(15, 23, 42, 0.95)',
      color: '#f8fafc',
      border: '1px solid rgba(255, 255, 255, 0.15)',
      borderRadius: '10px',
      padding: '10px 16px',
      font: '500 13px system-ui, -apple-system, sans-serif',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
      pointerEvents: 'none'
    });
    document.documentElement.append(toast);
    toastTimer = setTimeout(() => toast.remove(), 3500);
  }

  // Feeds (TikTok, Instagram) e sites sem barra reconhecível: um botão
  // pequeno aparece no canto do vídeo quando o mouse passa por cima.
  const OVERLAY_ID = 'floatmini-video-btn';
  let overlayBtn = null;
  let overlayVideo = null;
  let overlayHideTimer = null;

  function ensureOverlayButton() {
    if (overlayBtn?.isConnected) return overlayBtn;
    const btn = (overlayBtn = createNativeButton());
    btn.id = OVERLAY_ID;
    btn.dataset.floatmini = 'overlay';
    Object.assign(btn.style, {
      position: 'fixed',
      zIndex: '2147483646',
      width: '36px',
      height: '36px',
      background: 'rgba(0, 0, 0, 0.55)',
      display: 'none'
    });
    document.documentElement.append(btn);
    return btn;
  }

  function placeOverlay() {
    const btn = overlayBtn;
    const v = overlayVideo;
    if (!btn || !v?.isConnected) return;
    const rect = v.getBoundingClientRect();
    if (rect.width < 120 || rect.height < 80) {
      btn.style.display = 'none';
      return;
    }
    const left = isFeedPage() ? rect.left + 10 : rect.right - 46;
    btn.style.left = `${Math.round(left)}px`;
    btn.style.top = `${Math.round(Math.max(rect.top, 0) + 10)}px`;
  }

  let lastPointerCheck = 0;
  function onPagePointer(e) {
    if (!overlayBtn || Date.now() - lastPointerCheck < 100) return;
    lastPointerCheck = Date.now();
    if (isInstagramProfile() || window.documentPictureInPicture?.window) return;
    // YouTube: o ícone em cima do vídeo é só dos Shorts (não das prévias da página inicial).
    if (SITE === 'youtube' && !isFeedPage()) return;
    if (nativeButton?.isConnected && !IS_INSTAGRAM && !IS_TIKTOK) return;
    if (e.target === overlayBtn || overlayBtn.contains(e.target)) return;
    const hit = [...document.querySelectorAll('video')].find((v) => {
      const r = v.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && r.width >= 120;
    });
    if (!hit) return;
    overlayVideo = hit;
    overlayBtn.style.display = 'inline-flex';
    placeOverlay();
    clearTimeout(overlayHideTimer);
    overlayHideTimer = setTimeout(() => {
      if (!overlayBtn.matches(':hover')) overlayBtn.style.display = 'none';
    }, 2500);
  }
  document.addEventListener('mousemove', onPagePointer, listenerOpts({ passive: true, capture: true }));
  window.addEventListener('scroll', placeOverlay, listenerOpts({ passive: true, capture: true }));

  function attachFloatButton() {
    if (document.getElementById('floatmini-trigger-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'floatmini-trigger-btn';
    btn.type = 'button';
    btn.title = L('FloatMini: abrir em janela flutuante sempre no topo (Alt+P)');
    btn.textContent = L('🗗 Flutuar');
    const base = 'rgba(15, 23, 42, 0.88)';
    Object.assign(btn.style, {
      position: 'fixed',
      bottom: IS_MUSIC_SITE ? '104px' : '24px', // acima da barra de player do Spotify/YT Music
      right: '24px',
      zIndex: '2147483646',
      background: base,
      color: '#ffffff',
      border: '1px solid rgba(255, 255, 255, 0.2)',
      borderRadius: '8px',
      padding: '7px 12px',
      font: '600 12px system-ui, -apple-system, sans-serif',
      cursor: 'pointer',
      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.4)',
      transition: 'background 0.2s ease'
    });
    btn.addEventListener('mouseenter', () => (btn.style.background = '#2563eb'));
    btn.addEventListener('mouseleave', () => (btn.style.background = base));
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFloat();
    });
    document.body.append(btn);
  }

  // No YouTube e no YouTube Music o botão entra na barra de controles do
  // próprio player, ao lado das outras opções. Nos demais sites (Spotify,
  // sites com vídeo) continua o botão flutuante no canto da tela.
  const NATIVE_BUTTON_ID = 'floatmini-native-btn';
  let nativeButton = null;
  const FLOAT_ICON =
    'M19 11h-8v6h8v-6zm4 8V4.98C23 3.88 22.1 3 21 3H3c-1.1 0-2 .88-2 1.98V19c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2zm-2 .02H3V4.97h18v14.05z';

  // Lugares possíveis para o botão, do melhor para o pior. O layout dos
  // players muda com frequência, então tentamos vários pontos de ancoragem.
  function nativePlacements() {
    const out = [];
    const add = (parent, before = null) => parent && out.push({ parent, before });
    if (SITE === 'youtube') {
      add($('#movie_player .ytp-right-controls-left'), $('#movie_player .ytp-right-controls-left')?.firstChild);
      add($('#movie_player .ytp-right-controls'), $('#movie_player .ytp-right-controls')?.firstChild);
    }
    if (SITE === 'youtube-music') {
      const bar = findYtMusicBar();
      if (bar) {
        // Layout atual (ytmusic-miniplayer): tempo | 👍 👎 | volume | ⋮
        const actionBar = deep$('.ytMusicMiniPlayerActionBar, yt-video-action-bar-view-model', bar);
        if (actionBar) add(actionBar.parentNode, actionBar);
        const rightSection = deep$('.ytMusicMiniPlayerRightSection', bar);
        add(rightSection, rightSection?.firstChild);
        // Antes do "gostei" (layout intermediário)
        const like = deep$(
          'ytmusic-like-button-renderer, #like-button-renderer, segmented-like-dislike-button-view-model, like-button-view-model',
          bar
        );
        if (like) add(like.parentNode, like);
        const volume = deep$('#expand-volume, ytmusic-player-expanding-menu, .volume', bar);
        if (volume) add(volume.parentNode, volume);
        const buttons = deep$('.right-controls-buttons', bar);
        add(buttons, buttons?.firstChild);
        const right = deep$('#right-controls', bar);
        add(right, right?.firstChild);
      }
      // Último recurso: acha o 👍 da barra do player pela posição (embaixo da tela).
      const nearBottom = (el) => {
        const rect = el.getBoundingClientRect();
        return rect.height > 0 && rect.top > window.innerHeight - 140;
      };
      // Nunca numa linha de playlist/fila (o 👍 delas aparece no hover).
      const labeled = deepAll('[aria-label]', bar && isVisible(bar) ? bar : document)
        .filter((el) => nearBottom(el) && !el.closest(YTM_LIST_ROWS))
        .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
      const isDislike = (el) => /(não gostei|dislike)/i.test(el.getAttribute('aria-label'));
      const like = labeled.find((el) => !isDislike(el) && /(gostei|\blike\b|curtir)/i.test(el.getAttribute('aria-label')));
      const dislike = labeled.find(isDislike);
      if (like) {
        let anchor = like;
        while (anchor.parentElement && dislike && !anchor.parentElement.contains(dislike)) anchor = anchor.parentElement;
        add(anchor.parentNode, anchor);
      }
    }
    return out;
  }

  // Streaming e outros sites: o botão entra na barra do player, ao lado do
  // botão de tela cheia (quase todo player tem um).
  const FULLSCREEN_SELECTOR = [
    '[data-uia="control-fullscreen-enter"]',
    '[data-uia="control-fullscreen-exit"]',
    '.atvwebplayersdk-fullscreen-button',
    '[data-testid="player-ux-fullscreen-button"]',
    '[aria-label*="tela cheia" i]',
    '[aria-label*="full screen" i]',
    '[aria-label*="fullscreen" i]',
    '[title*="tela cheia" i]',
    '[title*="full screen" i]',
    '[title*="fullscreen" i]'
  ].join(', ');

  function findFullscreenButton() {
    let found = [...document.querySelectorAll(FULLSCREEN_SELECTOR)];
    if (!found.length) found = deepAll(FULLSCREEN_SELECTOR);
    const usable = found
      .map((node) => node.closest('button, [role="button"]') || node)
      .filter((node) => node.parentNode && node.id !== NATIVE_BUTTON_ID && isVisible(node));
    // O da barra do player fica embaixo: pega o mais baixo da tela.
    return usable.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0] || null;
  }

  function createNativeButton() {
    const btn = document.createElement('button');
    btn.id = NATIVE_BUTTON_ID;
    btn.type = 'button';
    btn.setAttribute('aria-label', L('Janela flutuante (FloatMini)'));
    btn.title = L('Janela flutuante sempre no topo (Alt+P)');
    if (SITE === 'youtube') btn.className = 'ytp-button';
    btn.dataset.floatmini = 'native';
    Object.assign(btn.style, {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      verticalAlign: 'top',
      width: SITE === 'youtube' ? '48px' : '40px',
      height: SITE === 'youtube' ? '100%' : '40px',
      padding: '0',
      margin: SITE === 'youtube-music' ? '0 4px' : '0',
      background: 'transparent',
      border: '0',
      borderRadius: '50%',
      color: '#ffffff',
      cursor: 'pointer',
      opacity: '0.9',
      flexShrink: '0'
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.fill = 'currentColor';
    svg.style.pointerEvents = 'none';
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', FLOAT_ICON);
    svg.append(path);
    btn.append(svg);
    btn.addEventListener('mouseenter', () => (btn.style.opacity = '1'));
    btn.addEventListener('mouseleave', () => (btn.style.opacity = '0.9'));
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const hovered = btn === overlayBtn ? overlayVideo : null;
      toggleFloat(hovered).finally(() => setTimeout(updateNativeButtonState, 100));
    });
    return btn;
  }

  // Azul enquanto a janela flutuante está aberta.
  function updateNativeButtonState() {
    const btn = nativeButton;
    if (!btn) return;
    const open = !!window.documentPictureInPicture?.window || !!document.pictureInPictureElement;
    btn.setAttribute('aria-pressed', String(open));
    btn.style.color = open ? '#3b82f6' : '#ffffff';
  }

  function refreshFloatButton() {
    if (!document.body || document.hidden) return;
    // YouTube Music sem lugar na barra: depois de ~20 s tenta só a cada ~10 s
    // (a busca varre a página toda).
    if (SITE === 'youtube-music' && (refreshFloatButton.misses || 0) > 10 && !nativeButton?.isConnected) {
      refreshFloatButton.skip = ((refreshFloatButton.skip || 0) + 1) % 5;
      if (refreshFloatButton.skip) return;
    }

    if (SITE === 'youtube' || SITE === 'youtube-music') {
      let btn = nativeButton;
      // Botão que foi parar numa linha de playlist: tira e encaixa de novo.
      if (btn && SITE === 'youtube-music' && btn.closest(YTM_LIST_ROWS)) btn.remove();
      if (!btn || !isVisible(btn)) {
        btn = nativeButton = btn || createNativeButton();
        // Testa cada lugar até o botão ficar visível.
        const placed = nativePlacements().some(({ parent, before }) => {
          parent.insertBefore(btn, before && before.parentNode === parent ? before : null);
          return isVisible(btn);
        });
        if (!placed) btn.remove();
      }
      const nativeOk = !!nativeButton?.isConnected;
      updateNativeButtonState();
      if (!nativeOk && SITE === 'youtube-music') refreshFloatButton.misses = (refreshFloatButton.misses || 0) + 1;
      else if (nativeOk) refreshFloatButton.misses = 0;
      // Só registra depois de ~10s tentando (a barra demora a carregar).
      if (!nativeOk && SITE === 'youtube-music' && refreshFloatButton.misses === 5 && !refreshFloatButton.logged) {
        refreshFloatButton.logged = true;
        const bar = findYtMusicBar();
        console.info(
          '[FloatMini] Não achei onde encaixar o botão na barra do YouTube Music.',
          bar ? `Barra: <${bar.tagName.toLowerCase()} id="${bar.id}" class="${bar.className}">` : 'Barra do player não encontrada.',
          `Shadow roots: ${allRoots().length - 1}`
        );
      }
      // YouTube Music sem barra reconhecível: volta para o botão no canto.
      if (nativeOk || SITE === 'youtube') {
        document.getElementById('floatmini-trigger-btn')?.remove();
        // Shorts não tem a barra do player comum: ícone em cima do vídeo.
        if (!nativeOk && isFeedPage()) ensureOverlayButton();
        else if (overlayBtn) overlayBtn.style.display = 'none';
        return;
      }
    }

    // Instagram (perfil desligado) e TikTok: só o botão em cima do vídeo.
    if (IS_INSTAGRAM || IS_TIKTOK) {
      document.getElementById('floatmini-trigger-btn')?.remove();
      if (isInstagramProfile()) {
        if (overlayBtn) overlayBtn.style.display = 'none';
        return;
      }
      ensureOverlayButton();
      return;
    }

    // Spotify: botão no canto, acima da barra do player.
    if (IS_MUSIC_SITE) {
      attachFloatButton();
      return;
    }

    // Streaming e outros sites com vídeo: na barra do player, ao lado da tela
    // cheia. Quando a barra some (vídeo tocando), o botão some junto.
    if (!document.querySelector('video')) {
      nativeButton?.remove();
      if (overlayBtn) overlayBtn.style.display = 'none';
      return;
    }
    if (!nativeButton?.isConnected || !nativeButton.parentNode?.isConnected) {
      const anchor = findFullscreenButton();
      if (anchor) {
        nativeButton = nativeButton || createNativeButton();
        const rect = anchor.getBoundingClientRect();
        if (rect.height >= 24) {
          nativeButton.style.width = `${Math.round(rect.width || rect.height)}px`;
          nativeButton.style.height = `${Math.round(rect.height)}px`;
        }
        anchor.parentNode.insertBefore(nativeButton, anchor);
      }
    }
    updateNativeButtonState();
    if (nativeButton?.isConnected) {
      if (overlayBtn) overlayBtn.style.display = 'none';
    } else {
      ensureOverlayButton();
    }
  }
  // Netflix: pede a ponte com o player (ver page-bridge.js).
  if (SITE === 'netflix') {
    try {
      chrome.runtime.sendMessage({ action: 'INJECT_PAGE_BRIDGE' })?.catch?.(() => {});
    } catch {
      /* sem background: a ponte vem pelo tab-bridge */
    }
  }

  refreshFloatButton();
  refreshTimerId = setInterval(() => {
    if (!isContextValid()) return disposeOrphan();
    refreshFloatButton();
  }, 2000);
  document.addEventListener('visibilitychange', () => !document.hidden && refreshFloatButton(), listenerOpts());
  // O YouTube troca de página sem recarregar; reposiciona o botão na hora.
  document.addEventListener('yt-navigate-finish', () => setTimeout(refreshFloatButton, 300), listenerOpts());

  // ---------------------------------------------------------------------------
  // Atalhos na página. Alt+P precisa ser tratado aqui (e não como atalho da
  // extensão) porque a tecla pressionada na página é o que autoriza o
  // navegador a abrir a janela flutuante.
  // ---------------------------------------------------------------------------
  document.addEventListener(
    'keydown',
    (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
      const target = e.target;
      if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '')) return;
      if (e.code === 'KeyP') {
        e.preventDefault();
        e.stopPropagation();
        toggleFloat();
      }
    },
    listenerOpts({ capture: true })
  );

  // ---------------------------------------------------------------------------
  // Mensagens do popup / background
  // ---------------------------------------------------------------------------
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const reply = (status) => sendResponse({ status });
    switch (message?.action) {
      case 'PING':
        reply('pong');
        return false;
      case 'TOGGLE_FLOAT': {
        const preferred = message.srcUrl
          ? [...document.querySelectorAll('video')].find(v => v.currentSrc === message.srcUrl || v.src === message.srcUrl)
          : null;
        toggleFloat(preferred).then(reply, () => reply('failed'));
        return true;
      }
      case 'SEEK': {
        const video = floatingVideo?.() || findMainVideo();
        if (!video || SITE === 'spotify') {
          reply('no_media');
        } else {
          seekBy(video, Number(message.seconds) || 0);
          reply('ok');
        }
        return false;
      }
      case 'SHUFFLE':
        reply(siteAction('shuffle') ? 'ok' : 'not_found');
        return false;
      case 'REPEAT':
        reply(siteAction('repeat') ? 'ok' : 'not_found');
        return false;
      default:
        return false;
    }
  });
})();
