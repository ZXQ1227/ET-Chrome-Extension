// On-device translation through Chrome's built-in Translator API (Chrome 138+).
// The API is only exposed to documents, not workers, so this module runs in the
// content script and the service worker stays the network fallback.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ETOnDevice = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const LANG_MAP = { 'zh-CN': 'zh-Hans', ja: 'ja', ko: 'ko', fr: 'fr', de: 'de', es: 'es' };
  const READY_STATES = new Set(['available', 'readily']);
  const DEFAULT_TIMEOUT = 1500;

  function defaultSource() {
    const global = typeof globalThis !== 'undefined' ? globalThis : null;
    return global && global.Translator && typeof global.Translator.create === 'function'
      ? global.Translator
      : null;
  }

  function withTimeout(promise, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const error = new Error('on-device translation timed out');
        error.name = 'TimeoutError';
        reject(error);
      }, ms);
      promise.then(
        value => { clearTimeout(timer); resolve(value); },
        error => { clearTimeout(timer); reject(error); }
      );
    });
  }

  function createOnDevice(source) {
    const api = source === undefined ? defaultSource() : source;
    const translators = new Map();
    const warming = new Set();

    // Kick off the model download so the next selection can use it. Failures are
    // expected while the browser has no model and are never surfaced.
    function warmUp(target) {
      if (!api || warming.has(target)) return;
      warming.add(target);
      try {
        Promise.resolve(api.create({ sourceLanguage: 'en', targetLanguage: target }))
          .then(translator => { if (translator) translators.set(target, translator); })
          .catch(() => {});
      } catch (_) {}
    }

    async function translate(text, lang) {
      const target = LANG_MAP[lang];
      if (!api || !target || typeof text !== 'string' || !text.trim()) return null;
      try {
        return await withTimeout((async () => {
          if (typeof api.availability === 'function') {
            const state = await api.availability({ sourceLanguage: 'en', targetLanguage: target });
            if (!READY_STATES.has(state)) {
              if (state === 'downloadable' || state === 'downloading') warmUp(target);
              return null;
            }
          }
          let translator = translators.get(target);
          if (!translator) {
            translator = await api.create({ sourceLanguage: 'en', targetLanguage: target });
            if (translator) translators.set(target, translator);
          }
          if (!translator || typeof translator.translate !== 'function') return null;
          const output = await translator.translate(text);
          return typeof output === 'string' && output.trim() ? output : null;
        })(), DEFAULT_TIMEOUT);
      } catch (_) {
        return null;
      }
    }

    return { translate };
  }

  return { createOnDevice, LANG_MAP };
});
