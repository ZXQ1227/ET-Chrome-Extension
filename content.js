(() => {
  if (window.__ET_EXTENSION_LOADED__) return;
  window.__ET_EXTENSION_LOADED__ = true;

  const host = document.createElement('div');
  host.id = 'et-extension-host';
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;inset:0;pointer-events:none;';
  document.documentElement.appendChild(host);
  const shadow = host.attachShadow({mode:'open'});

  const style = document.createElement('style');
  style.textContent = `
    *{box-sizing:border-box}
    .et-icon{position:fixed;display:none;pointer-events:auto;width:36px;height:36px;min-width:36px;min-height:36px;
      padding:0;margin:0;border:0;border-radius:11px;appearance:none;-webkit-appearance:none;
      display:flex;align-items:center;justify-content:center;box-sizing:border-box;
      color:#fff;font-family:Inter,Arial,sans-serif;font-size:15px;font-weight:700;line-height:1;
      letter-spacing:-.5px;text-align:center;white-space:nowrap;cursor:pointer;
      background:linear-gradient(135deg,#5847f5,#05a9d8);box-shadow:0 5px 18px #1d2b4a55;z-index:3}
    .et-card{position:fixed;display:none;pointer-events:auto;width: min(430px,calc(100vw - 24px));background:#f8f9fc;
      color:#172033;border:1px solid #dce2ed;border-radius:16px;box-shadow:0 18px 60px #10182845;
      font:14px/1.5 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;
      max-height:min(72vh,620px);overflow:auto;z-index:4}
    .et-top{min-height:66px;display:flex;align-items:center;gap:6px;padding:0 10px;border-bottom:1px solid #dce2ed}
    .et-logo{width:34px;height:34px;flex:none;border-radius:10px;background:linear-gradient(135deg,#5847f5,#05a9d8);color:white;
      display:grid;place-items:center;font-weight:800;font-size:14px}
    .et-select{height:36px;min-width:0;width:100%;flex:1;border:1px solid #c7d2fe;border-radius:10px;background:#f1f3ff;
      color:#5145e8;font-weight:650;padding:0 7px;font-size:12px}
    .et-swap{width:26px;height:30px;flex:none;border:0;border-radius:8px;background:transparent;color:#6558ed;
      display:grid;place-items:center;font-size:19px;cursor:pointer}
    .et-swap:hover{background:#eeedff}
    .et-swap:focus-visible{outline:2px solid #7667f7;outline-offset:2px}
    .et-top .et-tool{flex:none;padding:2px;width:23px}
    .et-tool{border:0;background:transparent;color:#64748b;font-size:19px;cursor:pointer;padding:3px}
    .et-collect{font-size:18px;color:#64748b;transition:color .15s,transform .15s}
    .et-collect:hover{color:#5145e8}
    .et-collect.is-saved{color:#5847f5}
    .et-toast{display:none;align-items:center;justify-content:space-between;gap:8px;margin-top:14px;padding:7px 11px;
      border-radius:10px;background:#eef2ff;color:#4338ca;font-size:12px}
    .et-toast.is-visible{display:flex}
    .et-toast-link{border:0;background:transparent;color:#5145e8;font-weight:700;font-size:12px;cursor:pointer;
      text-decoration:underline;padding:0;font-family:inherit}
    .et-body{padding:22px 20px 18px;min-height:170px}
    .et-source{font-size:13px;color:#8993a6;margin-bottom:9px;white-space:pre-wrap;overflow-wrap:anywhere}
    .et-source-pron{display:inline-flex;vertical-align:middle;align-items:center;justify-content:center;width:23px;height:23px;margin-left:6px;padding:2px;border:0;border-radius:6px;background:transparent;color:#e34b43;cursor:pointer;line-height:1}
    .et-source-pron:hover{background:#fff0ef}
    .et-source-pron svg{display:block;width:19px;height:19px}
    .et-source-pron:focus-visible{outline:2px solid #7667f7;outline-offset:2px}
    .et-word-line{display:flex;align-items:baseline;flex-wrap:wrap;column-gap:12px;row-gap:2px}
    .et-result{font-size:22px;line-height:1.45;color:#172033;white-space:pre-wrap;overflow-wrap:anywhere}
    .et-word-line .et-result{order:2}
    .et-phonetic{display:none;align-items:baseline;font-size:15px;color:#6558ed;font-style:italic;min-height:24px;order:1;flex:none}
    .et-phonetic-text{min-width:0;cursor:pointer;outline:none}
    .et-phonetic-text:hover{color:#5145e8}
    .et-phonetic-text:focus-visible{outline:2px solid #7667f7;outline-offset:3px;border-radius:3px}
    .et-divider{border-top:1px dashed #d6deeb;margin:18px 0 12px}
    .et-defs{display:flex;flex-direction:column;gap:8px}
    .et-defrow{display:flex;gap:10px;align-items:flex-start;color:#64748b;font-size:14px}
    .et-pos{flex:none;border:1px solid #c7d2fe;color:#5145e8;background:#f1f3ff;border-radius:7px;padding:2px 8px;font-weight:650}
    .et-error{font-size:13px;color:#b42318}
    .et-loading{color:#7b8496;font-size:14px}
    .et-note{font-size:11px;color:#8490a3;margin:-4px 0 9px}
    .et-retry{margin-left:8px;border:1px solid #c7d2fe;background:#f1f3ff;color:#5145e8;border-radius:8px;
      padding:3px 11px;font-size:12px;font-weight:650;cursor:pointer;font-family:inherit;vertical-align:middle}
    .et-retry:hover{background:#e6e9ff;border-color:#a5b4fc}
    .et-card button:focus-visible,.et-card select:focus-visible,.et-icon:focus-visible{outline:2px solid #7667f7;outline-offset:2px}
    @media(max-width:380px){.et-top{gap:4px;padding:0 7px}.et-logo{width:30px;height:30px}.et-select{font-size:11px;padding:0 4px}.et-swap{width:22px}.et-top .et-tool{width:20px}}
    @media(max-width:480px){.et-card{width:calc(100vw - 20px)}.et-body{padding:17px 15px}}
  `;
  shadow.appendChild(style);

  function t(key, fallback, substitutions) {
    try {
      const value = chrome && chrome.i18n && typeof chrome.i18n.getMessage === 'function'
        ? chrome.i18n.getMessage(key, substitutions)
        : '';
      return value || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  const LANGUAGE_OPTIONS_HTML = [
    ['en', t('langEn', 'English')],
    ['zh-CN', t('langZhCN', 'Chinese')],
    ['ja', t('langJa', 'Japanese')],
    ['ko', t('langKo', 'Korean')],
    ['fr', t('langFr', 'French')],
    ['de', t('langDe', 'German')],
    ['es', t('langEs', 'Spanish')]
  ].map(([code, label]) => `<option value="${code}">${escapeHtml(label)}</option>`).join('');

  const icon = document.createElement('button');
  icon.className = 'et-icon';
  icon.textContent = 'ET';
  icon.title = t('iconTitle', 'Translate selection');
  icon.setAttribute('aria-label', t('iconAriaLabel', 'Translate selected text'));
  shadow.appendChild(icon);

  const card = document.createElement('section');
  card.className = 'et-card';
  card.innerHTML = `
    <div class="et-top">
      <div class="et-logo">ET</div>
      <select class="et-select et-source-select" aria-label="${escapeHtml(t('sourceLangLabel', 'Source language'))}">
        ${LANGUAGE_OPTIONS_HTML}
      </select>
      <button class="et-swap" type="button" aria-label="${escapeHtml(t('swapAriaLabel', 'Swap source and target languages'))}" title="${escapeHtml(t('swapTitle', 'Swap languages'))}">⇄</button>
      <select class="et-select et-target-select" aria-label="${escapeHtml(t('targetLangLabel', 'Target language'))}">
        ${LANGUAGE_OPTIONS_HTML}
      </select>
      <button class="et-tool et-collect" data-action="collect" type="button" title="${escapeHtml(t('collectTitle', 'Save to notes'))}" aria-label="${escapeHtml(t('collectTitle', 'Save to notes'))}" aria-pressed="false">☆</button>
      <button class="et-tool" data-action="pin" title="${escapeHtml(t('pinTitle', 'Keep popup open'))}" aria-label="${escapeHtml(t('pinAriaLabel', 'Pin'))}" aria-pressed="false">📌</button>
      <button class="et-tool" data-action="close" title="${escapeHtml(t('closeLabel', 'Close'))}" aria-label="${escapeHtml(t('closeLabel', 'Close'))}">×</button>
    </div>
    <div class="et-body">
      <div class="et-source"></div>
      <div class="et-note"></div>
      <div class="et-word-line">
        <div class="et-phonetic">
          <span class="et-phonetic-text" role="button" tabindex="0" aria-label="${escapeHtml(t('playBritishAudio', 'Play British pronunciation'))}" title="${escapeHtml(t('clickToPlayBritishAudio', 'Click to play British pronunciation'))}"></span>
        </div>
        <div class="et-result"><span class="et-loading">${escapeHtml(t('translating', 'Translating…'))}</span></div>
      </div>
      <div class="et-divider"></div>
      <div class="et-defs"></div>
      <div class="et-toast" role="status" aria-live="polite">
        <span class="et-toast-text"></span>
        <button class="et-toast-link" type="button">${escapeHtml(t('openNotes', 'Open notes'))}</button>
      </div>
    </div>`;
  shadow.appendChild(card);

  const $ = s => card.querySelector(s);
  let selectedText = '';
  let selectedContextSentence = '';
  let selectionRect = null;
  let pinned = false;
  let popupState = 'closed';
  let sourceLang = 'en';
  let targetLang = 'zh-CN';
  let lastTranslatedText = '';
  let lastDictionaryIpa = '';
  let lastDictionaryDefs = [];
  let currentNoteSaved = false;
  let toastTimer = null;
  const collectButton = $('[data-action="collect"]');
  const toastEl = $('.et-toast');
  const toastTextEl = $('.et-toast-text');
  const toastLinkEl = $('.et-toast-link');
  const LANGUAGE_PAIR_KEY = 'et.languagePair';
  const SUPPORTED_LANGUAGES = new Set(['en', 'zh-CN', 'ja', 'ko', 'fr', 'de', 'es']);
  const sourceSelect = $('.et-source-select');
  const targetSelect = $('.et-target-select');
  const syncLanguageControls = () => {
    sourceSelect.value = sourceLang;
    targetSelect.value = targetLang;
    for (const option of sourceSelect.options) option.disabled = option.value === targetLang;
    for (const option of targetSelect.options) option.disabled = option.value === sourceLang;
  };
  const languageSettingsReady = (async () => {
    try {
      const stored = await chrome.storage.local.get(LANGUAGE_PAIR_KEY);
      const pair = stored && stored[LANGUAGE_PAIR_KEY];
      if (pair && SUPPORTED_LANGUAGES.has(pair.sourceLanguage) &&
          SUPPORTED_LANGUAGES.has(pair.targetLanguage) && pair.sourceLanguage !== pair.targetLanguage) {
        sourceLang = pair.sourceLanguage;
        targetLang = pair.targetLanguage;
      }
    } catch (_) {
      // Defaults remain usable when extension storage is temporarily unavailable.
    }
    syncLanguageControls();
  })();
  function persistLanguagePair() {
    try {
      void chrome.storage.local.set({
        [LANGUAGE_PAIR_KEY]: { sourceLanguage: sourceLang, targetLanguage: targetLang }
      }).catch(() => {});
    } catch (_) {}
  }
  const requestManager = window.ETRequestManager.createRequestManager();
  const onDevice = window.ETOnDevice ? window.ETOnDevice.createOnDevice() : null;
  let currentContext = null;
  let activeAudio = null;
  const pronunciationAudioCache = new Map();
  let britishAudioUrl = '';

  // Google remains the default path because its quality is clearly better. The
  // on-device model (capped at 1.5s inside on-device.js) only answers for rate
  // limiting or stalls. The worker allows one 4s attempt plus a 400ms retry
  // (8.4s worst case); the budgets below leave room for cold starts.
  const CACHE_PREFIX = 'et.tc.';
  const LEGACY_CACHE_INDEX = 'et.tc.index';
  const CACHE_LIMIT = 400;
  const CACHE_TTL = 30 * 24 * 60 * 60 * 1000;
  const CACHE_PRUNE_EVERY = 25;
  const MESSAGE_TIMEOUT = 12000;
  const DICTIONARY_TIMEOUT = 10000;
  // After one 429 the public endpoint is throttled for a while. Skipping it for
  // a minute keeps the on-device model in charge instead of re-failing each time.
  const REMOTE_COOLDOWN = 60000;
  let remoteCooldownUntil = 0;
  const MAX_QUERY_CHARS = 1800;
  const MAX_SELECTION_CHARS = 10000;
  const SOURCE_PREVIEW_CHARS = 300;
  let cacheWrites = 0;


  function hash(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  }

  // chrome.storage disappears if the extension is reloaded mid-page; a cache
  // miss is always safe, so swallow those failures instead of breaking the UI.
  async function cacheGet(key) {
    try {
      const k = CACHE_PREFIX + key;
      const got = await chrome.storage.local.get(k);
      const row = got && got[k];
      if (!row || typeof row.text !== 'string') return null;
      if (Date.now() - row.at > CACHE_TTL) { chrome.storage.local.remove(k); return null; }
      return row.text;
    } catch (_) {
      return null;
    }
  }

  // One key per translation. The old code rewrote a 400-entry index on every
  // save, so each write got slower as the cache filled. Pruning now runs
  // occasionally and never on the request path.
  async function cacheSet(key, text) {
    try {
      await chrome.storage.local.set({ [CACHE_PREFIX + key]: { text, at: Date.now() } });
      // Prune on the first save of a page session as well as periodically, so a
      // session that only translates a few times still keeps the cache bounded.
      if (cacheWrites++ === 0 || cacheWrites % CACHE_PRUNE_EVERY === 0) void pruneCache();
    } catch (_) {}
  }

  async function pruneCache() {
    try {
      const all = await chrome.storage.local.get(null);
      const stale = [];
      const live = [];
      for (const [k, row] of Object.entries(all || {})) {
        if (k === LEGACY_CACHE_INDEX) { stale.push(k); continue; }
        if (!k.startsWith(CACHE_PREFIX)) continue;
        if (!row || typeof row.at !== 'number' || Date.now() - row.at > CACHE_TTL) { stale.push(k); continue; }
        live.push([k, row.at]);
      }
      live.sort((a, b) => a[1] - b[1]);
      for (const row of live.splice(0, Math.max(0, live.length - CACHE_LIMIT))) stale.push(row[0]);
      if (stale.length) await chrome.storage.local.remove(stale);
    } catch (_) {}
  }

  function requestError(code, detail) {
    const error = new Error(detail);
    error.code = code;
    return error;
  }

  // Map a failure to something the reader can act on. The old catch-all
  // "Translation failed" told the user nothing about whether retrying helps.
  function messageFor(error) {
    switch (error && error.code) {
      case 'rate': return t('errorRate', 'The translation service is rate limiting requests. Try again in a minute.');
      case 'timeout': return t('errorTimeout', 'Translation timed out. Try again, or select a shorter passage.');
      case 'shape': return t('errorShape', 'The translation service returned an unexpected response.');
      case 'empty': return t('errorEmpty', 'The translation service returned an empty result.');
      default: return t('errorNetwork', 'Translation failed. Check your connection and try again.');
    }
  }

  // chrome.runtime.sendMessage cannot be aborted, so bound how long we wait for
  // the reply. A timeout here means the worker never answered; it maps to the
  // same "timed out" message so the reader still gets something actionable.
  function raceAbort(promise, signal) {
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        const error = new Error('aborted');
        error.name = 'AbortError';
        reject(error);
      };
      if (signal.aborted) { onAbort(); return; }
      signal.addEventListener('abort', onAbort, { once: true });
      promise.then(
        value => { signal.removeEventListener('abort', onAbort); resolve(value); },
        error => { signal.removeEventListener('abort', onAbort); reject(error); }
      );
    });
  }

  function closePopup(force = false) {
    if (pinned && !force) return;
    pinned = false;
    popupState = 'closed';
    // Dismissing the card must not cancel the translation in flight. Detach the
    // context so a late reply is not painted into a hidden card, but leave the
    // request itself running so its result can still be cached. Only a new
    // selection or a language change aborts in-flight work.
    requestManager.detach();
    currentContext = null;
    selectedText = '';
    selectedContextSentence = '';
    lastTranslatedText = '';
    lastDictionaryIpa = '';
    lastDictionaryDefs = [];
    setCollectState(false);
    hideToast();
    icon.style.display = 'none';
    card.style.display = 'none';
    const pinButton = card.querySelector('[data-action="pin"]');
    if (pinButton) { pinButton.style.opacity = '.65'; pinButton.title = t('pinTitle', 'Keep popup open'); pinButton.setAttribute('aria-pressed', 'false'); }
  }
  function setCollectState(saved) {
    currentNoteSaved = !!saved;
    if (!collectButton) return;
    collectButton.textContent = currentNoteSaved ? '★' : '☆';
    collectButton.classList.toggle('is-saved', currentNoteSaved);
    const label = currentNoteSaved
      ? t('collectedTitle', 'Saved to notes (click to remove)')
      : t('collectTitle', 'Save to notes');
    collectButton.title = label;
    collectButton.setAttribute('aria-label', label);
    collectButton.setAttribute('aria-pressed', String(currentNoteSaved));
  }
  function hideToast() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (toastEl) toastEl.classList.remove('is-visible');
  }
  function showToast(message, showOpenLink = false) {
    if (!toastEl || !toastTextEl) return;
    if (toastTimer) clearTimeout(toastTimer);
    toastTextEl.textContent = message;
    if (toastLinkEl) toastLinkEl.style.display = showOpenLink ? 'inline' : 'none';
    toastEl.classList.add('is-visible');
    toastTimer = setTimeout(hideToast, 3200);
  }
  function extractContextSentence(range, text) {
    try {
      let node = range && range.commonAncestorContainer;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      if (!node || !node.textContent) return '';
      const raw = node.textContent.replace(/\s+/g, ' ').trim();
      if (!raw || raw.length <= text.length) return '';
      const idx = raw.indexOf(text);
      if (idx === -1) return raw.slice(0, 300);
      let start = idx;
      while (start > 0 && idx - start < 160 && !/[.!?。！？\n]/.test(raw[start - 1])) start--;
      let end = idx + text.length;
      while (end < raw.length && end - (idx + text.length) < 160 && !/[.!?。！？\n]/.test(raw[end])) end++;
      if (end < raw.length && /[.!?。！？]/.test(raw[end])) end++;
      return raw.slice(start, end).trim().slice(0, 300);
    } catch (_) {
      return '';
    }
  }
  async function syncSavedIndicator(context) {
    setCollectState(false);
    if (!context) return;
    try {
      const res = await chrome.runtime.sendMessage({
        kind: 'noteCheck',
        sourceLang: context.sourceLang,
        targetLang: context.targetLang,
        sourceText: context.selectedText
      });
      if (currentContext !== context || popupState === 'closed') return;
      setCollectState(!!(res && res.ok && res.saved));
    } catch (_) {}
  }
  function hideAll() { closePopup(false); }
  function place(el, x, y, width=36, height=36) {
    const pad = 10;
    const left = Math.max(pad, Math.min(x, innerWidth - width - pad));
    const top = Math.max(pad, Math.min(y, innerHeight - height - pad));
    el.style.left = `${left}px`; el.style.top = `${top}px`;
  }
  function onSelection() {
    if (pinned) return;
    const sel = window.getSelection();
    const txt = sel ? sel.toString().trim() : '';
    // An empty selection is usually a bare click or a key that collapsed the
    // selection. Dismissal is the click handler's job; doing it here would also
    // hide the card when clicking a button collapsed the selection.
    if (!txt) {
      if (popupState === 'closed') closePopup(false);
      return;
    }
    // Same text while the card is showing: keep the result and the request that
    // is producing it. Ctrl/Shift/arrow keyups used to rebuild the selection
    // and cancel a translation that was already on its way.
    if (txt === selectedText && popupState !== 'closed') return;
    // Selections longer than MAX_SELECTION_CHARS would spend seconds in
    // getClientRects() and produce a card nobody can read. Everything up to
    // that limit is accepted and truncated for the request with a visible note.
    if (txt.length > MAX_SELECTION_CHARS) { closePopup(false); return; }
    selectedText = txt;
    currentContext = requestManager.createSelection(txt, sourceLang, targetLang);
    const range = sel.getRangeAt(0);
    selectedContextSentence = extractContextSentence(range, txt);
    selectionRect = range.getBoundingClientRect();
    // getClientRects() gives one rect per visual line; the last one is where
    // the selection actually ends. Use it so multi-line selections anchor the
    // icon to the end of the last line, not the top-right of the whole block.
    const rects = range.getClientRects();
    const endRect = rects.length ? rects[rects.length - 1] : selectionRect;
    placeSelectionIcon(endRect);
    popupState = 'closed';
    icon.style.display = 'grid';
    card.style.display = 'none';
  }
  // Position the ET icon at the right side of where the selection ends:
  // 1. Preferred: immediately to the right of the end rect, on the same line.
  // 2. No room on the right: drop just below the end of the selection,
  //    right-aligned with it (never up and to the right, never over the text).
  // 3. place() still clamps everything inside the viewport as a last resort.
  function placeSelectionIcon(rect) {
    const pad = 10, gap = 8, size = 36;
    const fitsRight = rect.right + gap + size <= innerWidth - pad;
    if (fitsRight) {
      place(icon, rect.right + gap, rect.top);
      return;
    }
    place(icon, Math.max(pad, rect.right - size), rect.bottom + gap);
  }
  document.addEventListener('mouseup', e => {
    if (e.composedPath().includes(host)) return;
    setTimeout(onSelection, 20);
  });
  document.addEventListener('keyup', e => {
    if (['Shift','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Control','Meta'].includes(e.key)) setTimeout(onSelection, 20);
  });

  // The Free Dictionary API only has entries for single words; a phrase would
  // just 404. (The previous copy of this pattern used /\\s/, which silently
  // dropped the whitespace class, so the two call sites disagreed.)
  function isDictionaryCandidate(text) {
    return /^[a-zA-Z][a-zA-Z'-]{0,60}$/.test(text);
  }

  function renderSourcePreview() {
    const sourcePreview = selectedText.length > SOURCE_PREVIEW_CHARS
      ? `${selectedText.slice(0, SOURCE_PREVIEW_CHARS)}…`
      : selectedText;
    const sourceNodes = [document.createTextNode(sourcePreview)];
    if (sourceLang === 'en') {
      const sourceAudioButton = document.createElement('button');
      sourceAudioButton.className = 'et-source-pron';
      sourceAudioButton.type = 'button';
      const britishAudioLabel = t('playBritishAudio', 'Play British pronunciation');
      sourceAudioButton.setAttribute('aria-label', britishAudioLabel);
      sourceAudioButton.title = britishAudioLabel;
      sourceAudioButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
      sourceNodes.push(sourceAudioButton);
    }
    $('.et-source').replaceChildren(...sourceNodes);
  }

  icon.addEventListener('click', async () => {
    if (!selectedText) return;
    await languageSettingsReady;
    if (!selectedText) return;
    const activeContext = requestManager.getCurrent();
    if (activeContext && (activeContext.sourceLang !== sourceLang || activeContext.targetLang !== targetLang)) {
      currentContext = requestManager.updateLanguagePair(sourceLang, targetLang);
    }
    icon.style.display='none';
    const anchor = selectionRect || {left:innerWidth/2, bottom:innerHeight/2, top:innerHeight/2};
    const width = Math.min(430, innerWidth - 20);
    const cardX = Math.max(10, Math.min(anchor.left, innerWidth - width - 10));
    // Size the card to the space actually available on the chosen side. A long
    // translation then scrolls inside the card instead of running off screen,
    // which the old fixed 320px assumption could not prevent.
    const spaceBelow = innerHeight - anchor.bottom - 24;
    const spaceAbove = anchor.top - 24;
    const openBelow = spaceBelow >= 280 || spaceBelow >= spaceAbove;
    const maxHeight = Math.max(180, Math.min(620, openBelow ? spaceBelow : spaceAbove));
    card.style.maxHeight = `${maxHeight}px`;
    place(card, cardX, openBelow ? anchor.bottom + 12 : anchor.top - 12 - maxHeight, width, maxHeight);
    popupState = 'open';
    card.style.display='block';
    renderSourcePreview();
    $('.et-result').innerHTML = `<span class="et-loading">${escapeHtml(t('translating', 'Translating…'))}</span>`;
    britishAudioUrl = '';
    lastTranslatedText = '';
    lastDictionaryIpa = '';
    lastDictionaryDefs = [];
    hideToast();
    $('.et-phonetic-text').textContent = '';
    $('.et-phonetic').style.display = 'none';
    $('.et-defs').innerHTML = '';
    const context = currentContext;
    if (!context) return;
    void syncSavedIndicator(context);
    const translationTask = translate(context);
    if (context.sourceLang === 'en' && isDictionaryCandidate(context.selectedText)) lookupWord(context);
    await translationTask;
  });

  async function translate(context) {
    const request = requestManager.begin('translation', context);
    if (!request) return;
    const { selectedText: text, targetLang: lang, sourceLang } = context;
    const result = $('.et-result');
    const note = $('.et-note');
    const query = text.slice(0, MAX_QUERY_CHARS);
    note.textContent = text.length > MAX_QUERY_CHARS
      ? t('truncatedNote', `Showing the first ${MAX_QUERY_CHARS} characters.`, [String(MAX_QUERY_CHARS)])
      : '';
    const key = `${sourceLang}:${lang}:${hash(query)}`;
    result.innerHTML = `<span class="et-loading">${escapeHtml(t('translating', 'Translating…'))}</span>`;
    try {
      const cached = await cacheGet(key);
      if (!requestManager.isCurrent(request)) return;
      if (cached) {
        if (requestManager.isVisible(request)) {
          lastTranslatedText = cached;
          result.textContent = cached;
        }
        return;
      }
      // Google's quality is clearly better, so the network stays the default.
      // The on-device model only takes over when the network is rate limited or
      // stalls, and during the cooldown a 429 starts, so a throttled IP stops
      // costing every request a failed round-trip first.
      const translateLocally = async () => {
        const value = onDevice && sourceLang === 'en' ? await onDevice.translate(query, lang) : null;
        if (!requestManager.isCurrent(request)) return 'stale';
        if (!value) return 'miss';
        void cacheSet(key, value);
        if (requestManager.isVisible(request)) {
          lastTranslatedText = value;
          result.textContent = value;
        }
        return 'hit';
      };

      if (Date.now() < remoteCooldownUntil) {
        if (await translateLocally() !== 'miss') return;
      }
      // Start the clock only now: a slow storage round-trip must not consume the
      // network budget and abort the request right after it is sent.
      const timer = setTimeout(() => request.controller.abort(), MESSAGE_TIMEOUT);
      let response;
      try {
        response = await raceAbort(
          chrome.runtime.sendMessage({ kind: 'translate', text: query, sourceLang, targetLang: lang }),
          request.controller.signal
        );
      } finally {
        clearTimeout(timer);
      }
      if (!requestManager.isCurrent(request)) return;
      if (!response || !response.ok) {
        const code = (response && response.code) || 'network';
        if (code === 'rate' || code === 'timeout') {
          if (code === 'rate') remoteCooldownUntil = Date.now() + REMOTE_COOLDOWN;
          if (await translateLocally() !== 'miss') return;
        }
        if (!requestManager.isVisible(request)) return;
        throw requestError(code, 'translation failed');
      }
      // Cache regardless of visibility: a dismissed card still produced a
      // usable result, and the next selection of the same text should be free.
      void cacheSet(key, response.text);
      if (!requestManager.isVisible(request)) return;
      lastTranslatedText = response.text;
      result.textContent = response.text;
    } catch (e) {
      if (!requestManager.isCurrent(request) || !requestManager.isVisible(request)) return;
      const code = e && e.name === 'AbortError' ? 'timeout' : (e && e.code) || 'network';
      result.innerHTML = `<span class="et-error">${escapeHtml(messageFor({ code }))}</span><button class="et-retry" type="button">${escapeHtml(t('retry', 'Retry'))}</button>`;
    } finally {
      requestManager.finish(request);
    }
  }

  async function lookupWord(context) {
    const request = requestManager.begin('dictionary', context);
    if (!request) return;
    const word = context.selectedText.trim();
    const timer = setTimeout(() => request.controller.abort(), DICTIONARY_TIMEOUT);
    try {
      const response = await raceAbort(
        chrome.runtime.sendMessage({ kind: 'dictionary', word }),
        request.controller.signal
      );
      if (!requestManager.isVisible(request)) return;
      if (!response || !response.ok || !Array.isArray(response.data)) return;
      const entry = response.data[0];
      if (!entry) return;
      const pronunciations = window.ETPronunciation.resolve(entry);
      const britishPronunciation = pronunciations['en-GB'];
      britishAudioUrl = britishPronunciation.audio || '';
      const britishIpa = britishPronunciation.ipa || entry.phonetic || '';
      lastDictionaryIpa = britishIpa;
      $('.et-phonetic-text').textContent = britishIpa;
      $('.et-phonetic').style.display = britishIpa ? 'flex' : 'none';

      const defs = [];
      for (const meaning of (entry.meanings || []).slice(0,3)) {
        const definition = meaning.definitions?.[0]?.definition;
        if (definition) defs.push({pos:meaning.partOfSpeech || 'Meaning', definition});
      }
      const translatingText = escapeHtml(t('translating', 'Translating…'));
      const unavailableText = t('definitionUnavailable', 'Definition translation unavailable');
      $('.et-defs').innerHTML = defs.map((d, index) =>
        `<div class="et-defrow"><span class="et-pos">${escapeHtml(d.pos)}</span><span class="et-definition" data-definition-index="${index}">${translatingText}</span></div>`
      ).join('');

      const resolvedDefs = defs.map(d => ({ pos: d.pos, meaning: d.definition }));
      // Dictionary definitions are English source text. Translate them into
      // the currently selected target language before showing them to readers.
      await Promise.all(defs.map(async (definition, index) => {
        try {
          const translated = await raceAbort(
            chrome.runtime.sendMessage({
              kind: 'translate',
              text: definition.definition.slice(0, MAX_QUERY_CHARS),
              sourceLang: 'en',
              targetLang: context.targetLang
            }),
            request.controller.signal
          );
          if (!requestManager.isVisible(request)) return;
          const target = card.querySelector('[data-definition-index="' + index + '"]');
          if (!target) return;
          if (translated && translated.ok && translated.text) {
            resolvedDefs[index] = { pos: definition.pos, meaning: translated.text };
            target.textContent = translated.text;
          } else {
            target.textContent = unavailableText;
          }
        } catch (_) {
          if (!requestManager.isVisible(request)) return;
          const target = card.querySelector('[data-definition-index="' + index + '"]');
          if (target) target.textContent = unavailableText;
        }
      }));
      if (requestManager.isVisible(request)) {
        lastDictionaryDefs = resolvedDefs;
        if (currentNoteSaved) {
          void chrome.runtime.sendMessage({
            kind: 'noteEnrich',
            sourceLang: context.sourceLang,
            targetLang: context.targetLang,
            sourceText: context.selectedText,
            phonetic: lastDictionaryIpa,
            audioUrl: britishAudioUrl,
            definitions: lastDictionaryDefs
          }).catch(() => {});
        }
      }
    } catch (_) {
      // Dictionary is optional; a failed lookup must not affect translation.
    } finally {
      clearTimeout(timer);
      requestManager.finish(request);
    }
  }

  async function applyLanguagePair(nextSourceLang, nextTargetLang) {
    if (!SUPPORTED_LANGUAGES.has(nextSourceLang) || !SUPPORTED_LANGUAGES.has(nextTargetLang) ||
        nextSourceLang === nextTargetLang) {
      syncLanguageControls();
      return;
    }
    sourceLang = nextSourceLang;
    targetLang = nextTargetLang;
    syncLanguageControls();
    persistLanguagePair();
    renderSourcePreview();
    if (!selectedText) return;
    currentContext = requestManager.updateLanguagePair(sourceLang, targetLang);
    if (!currentContext) return;
    $('.et-result').innerHTML = `<span class="et-loading">${escapeHtml(t('translating', 'Translating…'))}</span>`;
    britishAudioUrl = '';
    lastTranslatedText = '';
    lastDictionaryIpa = '';
    lastDictionaryDefs = [];
    hideToast();
    $('.et-phonetic-text').textContent = '';
    $('.et-phonetic').style.display = 'none';
    $('.et-defs').innerHTML = '';
    const context = currentContext;
    void syncSavedIndicator(context);
    const translationTask = translate(context);
    if (context.sourceLang === 'en' && isDictionaryCandidate(context.selectedText)) lookupWord(context);
    await translationTask;
  }

  collectButton.addEventListener('click', async () => {
    const context = currentContext;
    if (!context) return;
    if (currentNoteSaved) {
      try {
        const res = await chrome.runtime.sendMessage({
          kind: 'noteDelete',
          sourceLang: context.sourceLang,
          targetLang: context.targetLang,
          sourceText: context.selectedText
        });
        if (currentContext !== context) return;
        if (res && res.ok) {
          setCollectState(false);
          showToast(t('removedFromNotes', 'Removed from notes'), false);
        }
      } catch (_) {}
      return;
    }
    try {
      const res = await chrome.runtime.sendMessage({
        kind: 'noteSave',
        sourceLang: context.sourceLang,
        targetLang: context.targetLang,
        sourceText: context.selectedText,
        translatedText: lastTranslatedText,
        phonetic: lastDictionaryIpa,
        audioUrl: britishAudioUrl,
        definitions: lastDictionaryDefs,
        contextSentence: selectedContextSentence,
        sourcePage: {
          title: document.title || '',
          url: window.location && window.location.href ? window.location.href : ''
        }
      });
      if (currentContext !== context) return;
      if (res && res.ok) {
        setCollectState(true);
        showToast(t('savedToNotes', 'Saved to notes'), true);
      }
    } catch (_) {}
  });
  toastLinkEl.addEventListener('click', () => {
    void chrome.runtime.sendMessage({ kind: 'openNotesPage' }).catch(() => {});
  });

  sourceSelect.addEventListener('change', () => {
    void applyLanguagePair(sourceSelect.value, targetLang);
  });
  targetSelect.addEventListener('change', () => {
    void applyLanguagePair(sourceLang, targetSelect.value);
  });
  $('.et-swap').addEventListener('click', () => {
    void applyLanguagePair(targetLang, sourceLang);
  });
  card.querySelector('[data-action="close"]').addEventListener('click', () => closePopup(true));
  card.querySelector('[data-action="pin"]').addEventListener('click', e => {
    pinned = !pinned;
    popupState = pinned ? 'pinned' : 'open';
    e.currentTarget.style.opacity = pinned ? '1' : '.65';
    e.currentTarget.title = pinned ? t('unpinTitle', 'Unpin popup') : t('pinTitle', 'Keep popup open');
    e.currentTarget.setAttribute('aria-pressed', String(pinned));
  });
  function findExactVoice(locale) {
    const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    const normalized = locale.toLowerCase();
    return voices.find(voice => voice.lang.toLowerCase() === normalized) ||
      voices.find(voice => voice.lang.toLowerCase().startsWith(normalized + '-')) || null;
  }

  async function getPronunciationBlobUrl(audioUrl) {
    if (pronunciationAudioCache.has(audioUrl)) return pronunciationAudioCache.get(audioUrl);
    const response = await chrome.runtime.sendMessage({ kind: 'pronunciationAudio', url: audioUrl });
    if (!response || !response.ok || !response.audioBase64) {
      throw new Error('Accent-specific audio could not be loaded');
    }
    const binary = atob(response.audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: response.mimeType || 'audio/mpeg' });
    const blobUrl = URL.createObjectURL(blob);
    pronunciationAudioCache.set(audioUrl, blobUrl);
    return blobUrl;
  }

  async function playPronunciation(locale, audioUrl = '', text = selectedText) {
    if (activeAudio) { activeAudio.pause(); activeAudio = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();

    if (audioUrl) {
      try {
        const blobUrl = await getPronunciationBlobUrl(audioUrl);
        const audio = new Audio(blobUrl);
        activeAudio = audio;
        audio.playbackRate = 0.78;
        audio.addEventListener('ended', () => { if (activeAudio === audio) activeAudio = null; }, { once: true });
        await audio.play();
        return;
      } catch (_) {
        return;
      }
    }

    const voice = findExactVoice(locale);
    if (!voice) {
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.voice = voice;
    utterance.rate = 0.78;
    window.speechSynthesis.speak(utterance);
  }

  // Source paragraph and IPA-line controls share the existing British audio path.
  $('.et-source').addEventListener('click', e => {
    const button = e.target && e.target.closest ? e.target.closest('.et-source-pron') : null;
    if (!button) return;
    void playPronunciation('en-GB', britishAudioUrl, selectedText);
  });
  const phoneticControl = $('.et-phonetic-text');
  phoneticControl.addEventListener('click', () => {
    void playPronunciation('en-GB', britishAudioUrl, selectedText);
  });
  phoneticControl.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    void playPronunciation('en-GB', britishAudioUrl, selectedText);
  });

  // Retry after a failure: re-run the current selection in the current language
  // without making the reader re-select the text.
  card.addEventListener('click', e => {
    const button = e.target && e.target.closest ? e.target.closest('.et-retry') : null;
    if (!button) return;
    const context = currentContext;
    if (!context) return;
    button.disabled = true;
    translate(context);
  });

  document.addEventListener('click', e => {
    if (e.composedPath().includes(host)) return;
    closePopup(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && popupState !== 'closed') closePopup(true);
  });
  // Only page-level scrolling dismisses the card. Scroll events do not bubble,
  // but capture:true let every inner scroll container (feeds, chat panes, lazy
  // loaders) reach this listener and close the popup mid-translation.
  window.addEventListener('scroll', () => closePopup(false));
  window.addEventListener('resize', () => { if (!pinned) hideAll(); });
})();
