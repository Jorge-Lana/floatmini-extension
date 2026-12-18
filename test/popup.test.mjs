import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as flush } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
import { EXTRA_ORIGINS } from '../extension/extra-sites.js';

const readExtension = (file) => readFileSync(new URL('../extension/' + file, import.meta.url), 'utf8');
let run = 0;

function installGlobals(t, values) {
  for (const [key, value] of Object.entries(values)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value, writable: true });
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old);
      else delete globalThis[key];
    });
  }
}

async function openPopup(t, { lang = 'pt-BR', granted = new Set(), responses = [] } = {}) {
  const { window } = new JSDOM(readExtension('popup.html'));
  t.after(() => window.close());
  const { document, DOMParser } = window;
  const requested = [];
  const sent = [];
  const chrome = {
    runtime: { getManifest: () => ({ version: '4.1.1' }), getURL: () => 'chrome-extension://id/' },
    i18n: { getUILanguage: () => lang },
    storage: { local: { get: (_keys, cb) => cb({ floatCount: 6 }) } },
    tabs: {
      query: async () => [{ id: 1 }],
      sendMessage: async (_id, message) => {
        sent.push(message.action);
        return { status: responses.shift() };
      }
    },
    permissions: {
      contains: async ({ origins }) => origins.every((origin) => granted.has(origin)),
      getAll: async () => ({ origins: [...granted] }),
      request: async ({ origins }) => {
        requested.push(...origins);
        return false;
      },
      remove: async ({ origins }) => {
        for (const origin of origins) granted.delete(origin);
        return true;
      }
    },
    scripting: {
      getRegisteredContentScripts: async () => [],
      registerContentScripts: async () => {},
      unregisterContentScripts: async () => {}
    }
  };
  installGlobals(t, { window, document, DOMParser, chrome });
  // Cada popup deve executar novamente o módulo e conectar seus próprios botões.
  await import('../extension/popup.js?popup=' + ++run);
  await flush();
  return { document, requested, sent };
}

function accessibleLabel(element) {
  const id = element.getAttribute('aria-labelledby');
  if (id) return element.ownerDocument.getElementById(id)?.textContent.trim();
  return element.getAttribute('aria-label') || element.title;
}

for (const [lang, size, close] of [
  ['en-US', 'Video window size', /close|dismiss|don.t show again/i],
  ['es-ES', 'Tamaño de la ventana de video', /cerrar|descartar|no mostrar de nuevo/i]
]) {
  test('popup ' + lang + ' traduz a seção de vídeos curtos e a lista de sites', async (t) => {
    const { document } = await openPopup(t, { lang });
    const heading = document.querySelector('.size-selector + .section-title').textContent;
    const tooltip = document.querySelector('.extra-text').title;
    assert.match(heading, /TikTok.*Reels/);
    assert.doesNotMatch(heading, /\be Reels\b/);
    assert.match(tooltip, /TikTok.*Instagram/);
    if (lang === 'en-US') assert.match(tooltip, /TikTok and Instagram/);
  });
  test('popup ' + lang + ' traduz também os nomes acessíveis', async (t) => {
    const { document } = await openPopup(t, { lang });
    assert.equal(accessibleLabel(document.querySelector('.size-selector')), size);
    assert.match(accessibleLabel(document.querySelector('#rate-close')), close);
  });
}

test('popup apaga o erro anterior quando o controle seguinte responde ok', async (t) => {
  const { document, sent } = await openPopup(t, { responses: ['not_found', 'ok'] });
  const status = document.querySelector('#status');
  document.querySelector('[data-action="SHUFFLE"]').click();
  await flush();
  assert.equal(status.hidden, false);
  assert.match(status.textContent, /controle não existe/);
  document.querySelector('[data-action="SEEK"][data-seconds="10"]').click();
  await flush();
  assert.deepEqual(sent, ['SHUFFLE', 'SEEK']);
  assert.ok(status.hidden || !status.textContent.trim(), 'o erro ainda está visível');
});

test('popup permite revogar o acesso parcial sem pedir os outros sites', async (t) => {
  const granted = new Set([EXTRA_ORIGINS[0]]);
  const { document, requested } = await openPopup(t, { granted });
  const revoke = document.getElementById('extra-revoke');
  assert.ok(revoke && !revoke.closest('[hidden]') && !revoke.disabled, 'sem opção para revogar');
  revoke.click();
  await flush();
  assert.deepEqual([...granted], []);
  assert.deepEqual(requested, []);
  assert.ok(!revoke.isConnected || revoke.closest('[hidden]'), 'sem permissões, o botão deve sumir');
});

test('menu de contexto respeita o vídeo clicado mesmo após o convite de ativação', async (t) => {
  const { window } = new JSDOM('<video id="a" src="/a.mp4"></video><video id="b" src="/b.mp4"></video>', {
    url: 'https://example.org/', runScripts: 'outside-only', pretendToBeVisual: true
  });
  const pip = new JSDOM('<body></body>').window;
  t.after(() => {
    pip.dispatchEvent(new pip.Event('pagehide'));
    pip.close();
    window.close();
  });
  for (const video of window.document.querySelectorAll('video')) {
    Object.defineProperties(video, {
      paused: { value: video.id === 'b' },
      duration: { value: 100 },
      currentSrc: { value: video.src }
    });
  }
  let clickMenu, receive;
  const noop = { addListener() {} };
  installGlobals(t, {
    chrome: {
      runtime: { onInstalled: noop, onMessage: noop },
      commands: { onCommand: noop },
      contextMenus: { onClicked: { addListener: (fn) => { clickMenu = fn; } } },
      tabs: { sendMessage: (_id, message) => new Promise((resolve) => receive(message, {}, resolve)) }
    }
  });
  window.chrome = {
    storage: { local: { get: (_keys, cb) => cb({}), set() {} }, onChanged: noop },
    runtime: { onMessage: { addListener: (fn) => { receive = fn; } } }
  };
  const activation = { isActive: false };
  Object.defineProperty(window.navigator, 'userActivation', { value: activation });
  window.documentPictureInPicture = { window: null, requestWindow: async () => pip };
  window.eval(readExtension('content.js'));
  await import('../extension/background.js');
  clickMenu({ mediaType: 'video', srcUrl: 'https://example.org/b.mp4', menuItemId: 'floatmini-toggle' }, { id: 1 });
  await flush();
  activation.isActive = true;
  window.document.getElementById('floatmini-prompt').click();
  await flush();
  assert.equal(pip.document.querySelector('video')?.id, 'b');
});

test('dois eventos concorrentes de permissão não registram duas vezes o mesmo script', async (t) => {
  let onAdded, onStartup, attempts = 0;
  const noop = { addListener() {} };
  const registered = [];
  const api = {
    runtime: { onInstalled: noop, onMessage: noop, onStartup: { addListener: fn => { onStartup = fn; } } },
    commands: { onCommand: noop },
    contextMenus: { onClicked: noop },
    permissions: { contains: async () => true, onAdded: { addListener: fn => { onAdded = fn; } } },
    scripting: {
      getRegisteredContentScripts: async () => [...registered],
      registerContentScripts: async ([script]) => {
        attempts++;
        if (registered.some(s => s.id === script.id)) throw new Error('ID já registrado');
        registered.push(script);
      }
    }
  };
  installGlobals(t, { chrome: api });
  await import('../extension/background.js?concorrencia');
  await Promise.all([onStartup(), onAdded({ origins: EXTRA_ORIGINS })]);
  await flush();
  assert.equal(registered.length, 1);
  assert.equal(attempts, 1);
});
