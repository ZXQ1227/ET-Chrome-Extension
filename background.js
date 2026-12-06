// Network proxy for the content script. Content-script fetches are subject to
// the page's origin policy; the extension origin is not, and it gives us one
// place to bound requests, retry, and back off.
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

const HANDLERS = { translate, dictionary: lookupWord, pronunciationAudio };

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const handler = message && Object.prototype.hasOwnProperty.call(HANDLERS, message.kind)
    ? HANDLERS[message.kind]
    : null;
  if (!handler) return undefined;
  handler(message).then(sendResponse, () => sendResponse(failure('network')));
  return true;
});
