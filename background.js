// Network proxy for the content script. Content-script fetches are subject to
// the page's origin policy; the extension origin is not, and it gives us one
// place to bound requests, retry, and back off.
const TRANSLATE_ENDPOINT = 'https://translate.googleapis.com/translate_a/single';
const DICTIONARY_ENDPOINT = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const NETWORK_TIMEOUT = 4000;
const RETRY_DELAY = 400;
const MAX_TEXT_CHARS = 1800;
const MAX_WORD_CHARS = 80;
const LANGUAGE_CODES = new Set(['zh-CN', 'ja', 'ko', 'fr', 'de', 'es']);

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

async function translate({ text, lang } = {}) {
  if (typeof text !== 'string' || !text.trim()) return failure('empty');
  if (!LANGUAGE_CODES.has(lang)) return failure('shape');
  const query = text.slice(0, MAX_TEXT_CHARS);
  const url = `${TRANSLATE_ENDPOINT}?client=gtx&sl=en&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(query)}`;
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

const HANDLERS = { translate, dictionary: lookupWord };

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const handler = message && Object.prototype.hasOwnProperty.call(HANDLERS, message.kind)
    ? HANDLERS[message.kind]
    : null;
  if (!handler) return undefined;
  handler(message).then(sendResponse, () => sendResponse(failure('network')));
  return true;
});
