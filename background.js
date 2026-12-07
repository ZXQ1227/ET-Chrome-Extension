// Network proxy and local notes/Sayden bridge for ET.
if (typeof importScripts === 'function') {
  importScripts('notes-store.js', 'sayden-client.js');
}

const TRANSLATE_ENDPOINT = 'https://translate.googleapis.com/translate_a/single';
const DICTIONARY_ENDPOINT = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const DICTIONARY_AUDIO_HOST = 'api.dictionaryapi.dev';
const DICTIONARY_AUDIO_PATH = '/media/pronunciations/en/';
const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const NETWORK_TIMEOUT = 4000;
const RETRY_DELAY = 400;
const MAX_TEXT_CHARS = 1800;
const MAX_WORD_CHARS = 80;
const LANGUAGE_CODES = new Set(['en', 'zh-CN', 'ja', 'ko', 'fr', 'de', 'es']);
const SAYDEN_CONFIG_KEY = 'et.saydenConfig';
const LEGACY_SAVED_WORDS_KEY = 'savedWords';
const LEGACY_IMPORTED_KEY = 'et.legacyImported';

let notesServiceInstance = null;

function getNotesService() {
  if (!notesServiceInstance && typeof ETNotesStore !== 'undefined') {
    notesServiceInstance = ETNotesStore.createNotesService();
  }
  return notesServiceInstance;
}

function getStorageLocal() {
  return chrome && chrome.storage && chrome.storage.local ? chrome.storage.local : null;
}

function isExtensionPageSender(sender) {
  if (!sender) return false;
  if (typeof sender.url === 'string' && sender.url.startsWith('chrome-extension://')) {
    if (chrome && chrome.runtime && chrome.runtime.id) {
      return sender.url.startsWith(`chrome-extension://${chrome.runtime.id}/`);
    }
    return true;
  }
  return false;
}

async function readSaydenConfig() {
  const normalizer = typeof ETSaydenClient !== 'undefined'
    ? ETSaydenClient.normalizeConfig
    : (v => ({ host: '127.0.0.1', port: 47821, token: '', captureContext: true, captureUrl: true, ...v }));
  const storage = getStorageLocal();
  if (!storage) return normalizer({});
  try {
    const got = await storage.get(SAYDEN_CONFIG_KEY);
    return normalizer(got && got[SAYDEN_CONFIG_KEY]);
  } catch (_) {
    return normalizer({});
  }
}

function failure(code) {
  return { ok: false, code };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchJson(url, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
    let data = null;
    try { data = await response.json(); } catch (_) { data = null; }
    return { status: response.status, ok: response.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

// One retry, and only when the server answered with something retry-able.
// Retrying a timeout would just double the time the reader waits.
async function fetchWithRetry(url) {
  let response = await fetchJson(url, NETWORK_TIMEOUT);
  if (response.status === 429 || response.status >= 500) {
    await sleep(RETRY_DELAY);
    response = await fetchJson(url, NETWORK_TIMEOUT);
  }
  return response;
}

async function translate({ text, sourceLang = 'en', targetLang, lang } = {}) {
  // `lang` remains a compatibility alias for older in-flight extension messages.
  const target = targetLang || lang;
  if (typeof text !== 'string' || !text.trim()) return failure('empty');
  if (!LANGUAGE_CODES.has(sourceLang) || !LANGUAGE_CODES.has(target) || sourceLang === target) return failure('shape');
  const query = text.slice(0, MAX_TEXT_CHARS);
  const url = `${TRANSLATE_ENDPOINT}?client=gtx&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(query)}`;
  let response;
  try {
    response = await fetchWithRetry(url);
  } catch (e) {
    return failure(e && e.name === 'AbortError' ? 'timeout' : 'network');
  }
  if (response.status === 429) return failure('rate');
  if (!response.ok) return failure('network');
  if (!Array.isArray(response.data) || !Array.isArray(response.data[0])) return failure('shape');
  const translated = response.data[0].map(segment => (Array.isArray(segment) ? segment[0] : '')).filter(Boolean).join('');
  return translated ? { ok: true, text: translated } : failure('empty');
}

async function lookupWord({ word } = {}) {
  if (typeof word !== 'string' || !word.trim()) return failure('empty');
  const query = word.trim().slice(0, MAX_WORD_CHARS);
  try {
    const response = await fetchJson(DICTIONARY_ENDPOINT + encodeURIComponent(query), NETWORK_TIMEOUT);
    if (!response.ok || !Array.isArray(response.data)) return failure('empty');
    return { ok: true, data: response.data };
  } catch (e) {
    return failure(e && e.name === 'AbortError' ? 'timeout' : 'network');
  }
}


function toBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function pronunciationAudio({ url } = {}) {
  let parsed;
  try { parsed = new URL(url); } catch (_) { return failure('shape'); }
  if (parsed.protocol !== 'https:' || parsed.hostname !== DICTIONARY_AUDIO_HOST ||
      !parsed.pathname.startsWith(DICTIONARY_AUDIO_PATH) || !/-(uk|us)\.mp3$/i.test(parsed.pathname)) {
    return failure('shape');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT);
  try {
    const response = await fetch(parsed.href, { signal: controller.signal, credentials: 'omit' });
    if (!response.ok) return failure('network');
    const mimeType = (response.headers.get('content-type') || 'audio/mpeg').split(';')[0];
    if (!mimeType.startsWith('audio/')) return failure('shape');
    const buffer = await response.arrayBuffer();
    if (!buffer.byteLength || buffer.byteLength > MAX_AUDIO_BYTES) return failure('shape');
    return { ok: true, mimeType, audioBase64: toBase64(new Uint8Array(buffer)) };
  } catch (e) {
    return failure(e && e.name === 'AbortError' ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

async function noteCheck({ sourceLang, targetLang, sourceText } = {}) {
  const service = getNotesService();
  if (!service) return failure('unavailable');
  const note = await service.findByContext(sourceLang, targetLang, sourceText);
  return { ok: true, saved: !!note, note };
}

async function noteSave(message = {}) {
  const service = getNotesService();
  if (!service) return failure('unavailable');
  const config = await readSaydenConfig();
  const payload = {
    sourceLang: message.sourceLang,
    targetLang: message.targetLang,
    sourceText: message.sourceText,
    translatedText: message.translatedText,
    phonetic: message.phonetic,
    audioUrl: message.audioUrl,
    definitions: message.definitions,
    contextSentence: config.captureContext ? message.contextSentence : '',
    sourcePage: config.captureUrl
      ? message.sourcePage
      : { title: message.sourcePage && message.sourcePage.title ? message.sourcePage.title : '', url: '', domain: '' }
  };
  return service.saveNote(payload);
}

async function noteEnrich({ sourceLang, targetLang, sourceText, phonetic, audioUrl, definitions } = {}) {
  const service = getNotesService();
  if (!service) return failure('unavailable');
  return service.enrichDictionary(sourceLang, targetLang, sourceText, { phonetic, audioUrl, definitions });
}

async function noteDelete(message = {}, sender) {
  const service = getNotesService();
  if (!service) return failure('unavailable');
  if (Array.isArray(message.ids)) {
    if (!isExtensionPageSender(sender)) return failure('forbidden');
    return service.removeMany(message.ids);
  }
  if (typeof message.id === 'string' && message.id.trim()) {
    if (!isExtensionPageSender(sender)) return failure('forbidden');
    return service.removeById(message.id.trim());
  }
  return service.removeByContext(message.sourceLang, message.targetLang, message.sourceText);
}

async function noteList({ filters } = {}, sender) {
  if (!isExtensionPageSender(sender)) return failure('forbidden');
  const service = getNotesService();
  if (!service) return failure('unavailable');
  const result = await service.listNotes(filters || {});
  let legacyCount = 0;
  const storage = getStorageLocal();
  if (storage) {
    try {
      const got = await storage.get([LEGACY_SAVED_WORDS_KEY, LEGACY_IMPORTED_KEY]);
      if (!got[LEGACY_IMPORTED_KEY] && Array.isArray(got[LEGACY_SAVED_WORDS_KEY])) {
        legacyCount = got[LEGACY_SAVED_WORDS_KEY].filter(w => typeof w === 'string' && w.trim()).length;
      }
    } catch (_) {}
  }
  return { ...result, legacyCount };
}

async function noteUpdate({ id, userNote } = {}, sender) {
  if (!isExtensionPageSender(sender)) return failure('forbidden');
  const service = getNotesService();
  if (!service) return failure('unavailable');
  return service.updateUserNote(id, userNote);
}

async function noteImportLegacy(_message, sender) {
  if (!isExtensionPageSender(sender)) return failure('forbidden');
  const service = getNotesService();
  const storage = getStorageLocal();
  if (!service || !storage) return failure('unavailable');
  const got = await storage.get(LEGACY_SAVED_WORDS_KEY);
  const savedWords = Array.isArray(got && got[LEGACY_SAVED_WORDS_KEY]) ? got[LEGACY_SAVED_WORDS_KEY] : [];
  const result = await service.importLegacySavedWords(savedWords);
  try { await storage.set({ [LEGACY_IMPORTED_KEY]: true }); } catch (_) {}
  return result;
}

async function saydenGetConfig(_message, sender) {
  if (!isExtensionPageSender(sender)) return failure('forbidden');
  const config = await readSaydenConfig();
  return { ok: true, config };
}

async function saydenSaveConfig({ config } = {}, sender) {
  if (!isExtensionPageSender(sender)) return failure('forbidden');
  const storage = getStorageLocal();
  if (!storage || typeof ETSaydenClient === 'undefined') return failure('unavailable');
  const normalized = ETSaydenClient.normalizeConfig(config);
  await storage.set({ [SAYDEN_CONFIG_KEY]: normalized });
  return { ok: true, config: normalized };
}

async function saydenHealth(message = {}, sender) {
  if (!isExtensionPageSender(sender)) return failure('forbidden');
  if (typeof ETSaydenClient === 'undefined') return failure('unavailable');
  const config = message.config ? ETSaydenClient.normalizeConfig(message.config) : await readSaydenConfig();
  return ETSaydenClient.checkHealth(config, fetch);
}

async function saydenSync({ noteIds } = {}, sender) {
  if (!isExtensionPageSender(sender)) return failure('forbidden');
  const service = getNotesService();
  if (!service || typeof ETSaydenClient === 'undefined' || typeof ETNotesStore === 'undefined') {
    return failure('unavailable');
  }
  const notes = await service.getNotesByIds(noteIds);
  if (!notes.length) return failure('empty');
  const config = await readSaydenConfig();
  const batch = ETNotesStore.buildSaydenBatch(notes);
  const res = await ETSaydenClient.syncBatch(config, batch, fetch);
  if (!res.ok) return res;
  await service.applySyncResults(res.results);
  let synced = 0;
  let skipped = 0;
  let failed = 0;
  for (const item of res.results) {
    if (item && (item.status === 'created' || item.status === 'updated' || item.status === 'duplicate')) synced++;
    else if (item && item.status === 'skipped') skipped++;
    else failed++;
  }
  return { ok: true, batchId: res.batchId, synced, skipped, failed, results: res.results };
}

async function openNotesPage({ hash = '' } = {}) {
  if (chrome && chrome.tabs && typeof chrome.tabs.create === 'function' &&
      chrome.runtime && typeof chrome.runtime.getURL === 'function') {
    const suffix = typeof hash === 'string' && hash.startsWith('#') ? hash : '';
    await chrome.tabs.create({ url: chrome.runtime.getURL(`notes.html${suffix}`) });
    return { ok: true };
  }
  return failure('unavailable');
}

const HANDLERS = {
  translate,
  dictionary: lookupWord,
  pronunciationAudio,
  noteCheck,
  noteSave,
  noteEnrich,
  noteDelete,
  noteList,
  noteUpdate,
  noteImportLegacy,
  saydenGetConfig,
  saydenSaveConfig,
  saydenHealth,
  saydenSync,
  openNotesPage
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handler = message && Object.prototype.hasOwnProperty.call(HANDLERS, message.kind)
    ? HANDLERS[message.kind]
    : null;
  if (!handler) return undefined;
  handler(message, sender).then(sendResponse, () => sendResponse(failure('network')));
  return true;
});
