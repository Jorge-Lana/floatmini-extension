// FloatMini - service worker (Manifest V3)
import { sendToTab } from './tab-bridge.js';
import { syncExtraScripts, grantedOrigins } from './extra-sites.js';

const MENU_ID = 'floatmini-toggle';

// Streamings, TikTok e Instagram: mantém o content script de acordo com a permissão.
// Só o background altera o registro. Cada evento relê as permissões depois
// de a atualização anterior terminar, inclusive quando ela falha.
let pendingSync = Promise.resolve();
function syncFeeds() {
  pendingSync = pendingSync.then(syncExtraScripts)
    .catch((err) => console.warn('[FloatMini] sites extras:', err?.message || err));
  return pendingSync;
}
chrome.runtime.onStartup?.addListener(syncFeeds);
chrome.permissions?.onAdded?.addListener(syncFeeds);
chrome.permissions?.onRemoved?.addListener(syncFeeds);

// Atualização: as abas abertas ficam com o content script antigo (órfão).
// Injeta o novo nas abas dos sites suportados; o novo desativa o órfão.
async function reinjectOpenTabs() {
  const patterns = new Set(chrome.runtime.getManifest().content_scripts?.flatMap((c) => c.matches) || []);
  for (const origin of await grantedOrigins()) patterns.add(origin);
  if (!patterns.size) return;
  const tabs = await chrome.tabs.query({ url: [...patterns] });
  await Promise.all(
    tabs.map(async (tab) => {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        await chrome.scripting
          .executeScript({ target: { tabId: tab.id }, files: ['page-bridge.js'], world: 'MAIN' })
          .catch(() => {});
      } catch {
        /* aba protegida ou sem permissão: ignora */
      }
    })
  );
}

chrome.runtime.onInstalled.addListener((details) => {
  syncFeeds();
  if (details?.reason === 'update') {
    reinjectOpenTabs().catch((err) => console.warn('[FloatMini] reinjeção:', err?.message || err));
  }
  // removeAll evita o erro de id duplicado quando a extensão é atualizada.
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: chrome.i18n?.getMessage?.('menuOpen') || 'Abrir na janela flutuante (FloatMini)',
      contexts: ['page', 'video', 'audio']
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID && tab?.id !== undefined) {
    forward(tab.id, { action: 'TOGGLE_FLOAT', srcUrl: info.mediaType === 'video' ? info.srcUrl : undefined });
  }
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (tab?.id === undefined) return;
  if (command === 'toggle-float') forward(tab.id, { action: 'TOGGLE_FLOAT' });
});

function forward(tabId, message) {
  sendToTab(tabId, message).catch((err) => {
    console.warn('[FloatMini] Não foi possível falar com a aba:', err?.message || err);
    notifyFailure();
  });
}

// Menu e atalho não têm onde mostrar erro: usa o selo do ícone da extensão.
function notifyFailure() {
  try {
    const title = chrome.i18n?.getMessage?.('menuFailed') || 'FloatMini: não foi possível abrir nesta aba. Recarregue a página (F5).';
    chrome.action.setBadgeBackgroundColor({ color: '#dc2626' });
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setTitle({ title });
    setTimeout(() => {
      chrome.action.setBadgeText({ text: '' });
      chrome.action.setTitle({ title: chrome.runtime.getManifest().action?.default_title || 'FloatMini' });
    }, 6000);
  } catch {
    /* sem chrome.action */
  }
}

// Netflix: a ponte com o player (avançar/voltar sem travar) roda no mundo
// da página. Quando o content script foi carregado pelos sites extras, ele
// pede a ponte aqui.
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.action !== 'INJECT_PAGE_BRIDGE' || sender.tab?.id === undefined) return false;
  chrome.scripting
    .executeScript({ target: { tabId: sender.tab.id }, files: ['page-bridge.js'], world: 'MAIN' })
    .catch(() => {});
  return false;
});
