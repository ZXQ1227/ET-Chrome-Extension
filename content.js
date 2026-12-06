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
    .et-top{height:58px;display:flex;align-items:center;gap:10px;padding:0 14px;border-bottom:1px solid #dce2ed}
    .et-logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#5847f5,#05a9d8);color:white;
      display:grid;place-items:center;font-weight:800;font-size:14px}
    .et-lang{font-weight:650;color:#64748b;white-space:nowrap}
    .et-select{height:36px;min-width:130px;flex:1;border:1px solid #c7d2fe;border-radius:10px;background:#f1f3ff;
      color:#5145e8;font-weight:650;padding:0 10px;font-size:14px}
    .et-tool{border:0;background:transparent;color:#64748b;font-size:19px;cursor:pointer;padding:3px}
    .et-body{padding:22px 20px 18px;min-height:170px}
    .et-source{font-size:13px;color:#8993a6;margin-bottom:9px;white-space:pre-wrap;overflow-wrap:anywhere}
    .et-result{font-size:22px;line-height:1.45;color:#172033;white-space:pre-wrap;overflow-wrap:anywhere}
    .et-phonetic{display:flex;align-items:center;gap:7px;font-size:15px;color:#6558ed;font-style:italic;margin-top:8px;min-height:24px}
    .et-phonetic-text{min-width:0}
    .et-inline-pron{display:none;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:2px;
      border:0;border-radius:6px;background:transparent;color:#e34b43;cursor:pointer}
    .et-inline-pron:hover{background:#fff0ef}
    .et-inline-pron svg{width:19px;height:19px;display:block}
    .et-divider{border-top:1px dashed #d6deeb;margin:18px 0 12px}
    .et-defs{display:flex;flex-direction:column;gap:8px}
    .et-defrow{display:flex;gap:10px;align-items:flex-start;color:#64748b;font-size:14px}
    .et-pos{flex:none;border:1px solid #c7d2fe;color:#5145e8;background:#f1f3ff;border-radius:7px;padding:2px 8px;font-weight:650}
    .et-foot{border-top:1px solid #dce2ed;padding:12px 14px;display:flex;align-items:center;justify-content:center}

    .et-pron-group{display:flex;align-items:center;gap:12px;width:100%;max-width:360px;min-width:0}
    .et-pron{appearance:none;-webkit-appearance:none;min-width:0;flex:1;border:0;background:#f0f2f6;border-radius:999px;
      padding:10px 14px;color:#172033;font-size:13px;font-weight:650;cursor:pointer;display:flex;align-items:center;
      justify-content:center;gap:8px;white-space:nowrap;transition:background .16s ease,transform .16s ease}
    .et-pron:hover{background:#e8ebf1}
    .et-pron:active{transform:scale(.98)}
    .et-pron .et-accent{font-size:12px;color:#737b89;font-weight:500;letter-spacing:.01em}
    .et-pron .et-ipa{font-size:13px;color:#858b98;font-weight:450;font-family:Inter,Arial,sans-serif}
    .et-pron .et-speak{color:#e34b43;display:inline-flex;align-items:center;justify-content:center;flex:none}
    .et-pron .et-speak svg{width:17px;height:17px;display:block}
    .et-pron-separator{width:1px;height:30px;background:#d9dde5;flex:none}
    .et-status{font-size:11px;color:#8490a3;display:none}
    .et-error{font-size:13px;color:#b42318}
    .et-loading{color:#7b8496;font-size:14px}
    .et-note{font-size:11px;color:#8490a3;margin:-4px 0 9px}
    .et-retry{margin-left:8px;border:1px solid #c7d2fe;background:#f1f3ff;color:#5145e8;border-radius:8px;
      padding:3px 11px;font-size:12px;font-weight:650;cursor:pointer;font-family:inherit;vertical-align:middle}
    .et-retry:hover{background:#e6e9ff;border-color:#a5b4fc}
    .et-card button:focus-visible,.et-card select:focus-visible,.et-icon:focus-visible{outline:2px solid #7667f7;outline-offset:2px}
    @media(max-width:480px){.et-card{width:calc(100vw - 20px)}.et-top{gap:7px;padding:0 10px}.et-select{min-width:95px}.et-body{padding:17px 15px}}
  `;
  shadow.appendChild(style);

  const icon = document.createElement('button');
  icon.className = 'et-icon';
  icon.textContent = 'ET';
  icon.title = 'Translate selection';
  icon.setAttribute('aria-label','Translate selected text');
  shadow.appendChild(icon);

  const card = document.createElement('section');
  card.className = 'et-card';
  card.innerHTML = `
    <div class="et-top">
      <div class="et-logo">ET</div>
      <span class="et-lang">EN</span>
      <select class="et-select" aria-label="Translation language">
        <option value="zh-CN">Chinese</option><option value="ja">Japanese</option>
        <option value="ko">Korean</option><option value="fr">French</option>
        <option value="de">German</option><option value="es">Spanish</option>
      </select>
      <button class="et-tool" data-action="pin" title="Keep popup open" aria-label="Pin" aria-pressed="false">📌</button>
      <button class="et-tool" data-action="close" title="Close" aria-label="Close">×</button>
    </div>
    <div class="et-body">
      <div class="et-source"></div>
      <div class="et-note"></div>
      <div class="et-result"><span class="et-loading">Translating…</span></div>
      <div class="et-phonetic">
        <span class="et-phonetic-text"></span>
        <button class="et-inline-pron" type="button" data-inline-voice="en-GB" aria-label="播放英式发音" title="播放英式发音">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>
        </button>
      </div>
      <div class="et-divider"></div>
      <div class="et-defs"></div>
    </div>
    <div class="et-foot" aria-label="Pronunciation">
      <div class="et-pron-group">
        <button class="et-pron" data-voice="en-GB" aria-label="Play British pronunciation">
          <span class="et-accent">英</span><span class="et-ipa" data-ipa="en-GB">/ — /</span>
          <span class="et-speak" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></span>
        </button>
        <span class="et-pron-separator" aria-hidden="true"></span>
        <button class="et-pron" data-voice="en-US" aria-label="Play American pronunciation">
          <span class="et-accent">美</span><span class="et-ipa" data-ipa="en-US">/ — /</span>
          <span class="et-speak" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></span>
        </button>
      </div>
      <span class="et-status" aria-live="polite">Read original text</span>
    </div>`;
  shadow.appendChild(card);

  const $ = s => card.querySelector(s);
  let selectedText = '';
  let selectionRect = null;
  let pinned = false;
  let popupState = 'closed';
  let targetLang = 'zh-CN';
  const requestManager = window.ETRequestManager.createRequestManager();
  const onDevice = window.ETOnDevice ? window.ETOnDevice.createOnDevice() : null;
  let currentContext = null;
  let activeAudio = null;
  const pronunciationAudioCache = new Map();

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
      case 'rate': return 'The translation service is rate limiting requests. Try again in a minute.';
      case 'timeout': return 'Translation timed out. Try again, or select a shorter passage.';
      case 'shape': return 'The translation service returned an unexpected response.';
      case 'empty': return 'The translation service returned an empty result.';
      default: return 'Translation failed. Check your connection and try again.';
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
    icon.style.display = 'none';
    card.style.display = 'none';
    const pinButton = card.querySelector('[data-action="pin"]');
    if (pinButton) { pinButton.style.opacity = '.65'; pinButton.title = 'Keep popup open'; pinButton.setAttribute('aria-pressed', 'false'); }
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
    currentContext = requestManager.createSelection(txt, 'en', targetLang);
    const range = sel.getRangeAt(0);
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

  icon.addEventListener('click', async () => {
    if (!selectedText) return;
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
    $('.et-source').textContent = selectedText.length > SOURCE_PREVIEW_CHARS
      ? `${selectedText.slice(0, SOURCE_PREVIEW_CHARS)}…`
      : selectedText;
    $('.et-result').innerHTML = '<span class="et-loading">Translating…</span>';
    $('.et-phonetic-text').textContent = '';
    $('.et-inline-pron').style.display = 'none';
    $('[data-ipa="en-GB"]').textContent = '/ — /';
    $('[data-ipa="en-US"]').textContent = '/ — /';
    $('.et-defs').innerHTML = '';
    $('.et-status').textContent = 'Read original text';
    const context = currentContext;
    if (!context) return;
    const translationTask = translate(context);
    if (isDictionaryCandidate(context.selectedText)) lookupWord(context);
    await translationTask;
  });

  async function translate(context) {
    const request = requestManager.begin('translation', context);
    if (!request) return;
    const { selectedText: text, targetLang: lang, sourceLang } = context;
    const result = $('.et-result');
    const note = $('.et-note');
    const query = text.slice(0, MAX_QUERY_CHARS);
    note.textContent = text.length > MAX_QUERY_CHARS ? `Showing the first ${MAX_QUERY_CHARS} characters.` : '';
    const key = `${sourceLang}:${lang}:${hash(query)}`;
    result.innerHTML = '<span class="et-loading">Translating…</span>';
    try {
      const cached = await cacheGet(key);
      if (!requestManager.isCurrent(request)) return;
      if (cached) {
        if (requestManager.isVisible(request)) {
          result.textContent = cached;
          $('.et-status').textContent = 'Cached result';
        }
        return;
      }
      // Google's quality is clearly better, so the network stays the default.
      // The on-device model only takes over when the network is rate limited or
      // stalls, and during the cooldown a 429 starts, so a throttled IP stops
      // costing every request a failed round-trip first.
      const translateLocally = async () => {
        const value = onDevice ? await onDevice.translate(query, lang) : null;
        if (!requestManager.isCurrent(request)) return 'stale';
        if (!value) return 'miss';
        void cacheSet(key, value);
        if (requestManager.isVisible(request)) {
          result.textContent = value;
          $('.et-status').textContent = 'On-device result';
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
          chrome.runtime.sendMessage({ kind: 'translate', text: query, lang }),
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
      result.textContent = response.text;
      $('.et-status').textContent = 'Read original text';
    } catch (e) {
      if (!requestManager.isCurrent(request) || !requestManager.isVisible(request)) return;
      const code = e && e.name === 'AbortError' ? 'timeout' : (e && e.code) || 'network';
      result.innerHTML = `<span class="et-error">${escapeHtml(messageFor({ code }))}</span><button class="et-retry" type="button">Retry</button>`;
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
      for (const locale of ['en-GB', 'en-US']) {
        const button = card.querySelector('[data-voice="' + locale + '"]');
        const pronunciation = pronunciations[locale];
        button.dataset.audioUrl = pronunciation.audio;
        $('[data-ipa="' + locale + '"]').textContent = pronunciation.ipa || '音标暂不可用';
      }
      const britishIpa = pronunciations['en-GB'].ipa || entry.phonetic || '';
      $('.et-phonetic-text').textContent = britishIpa;
      $('.et-inline-pron').style.display = britishIpa ? 'inline-flex' : 'none';

      const defs = [];
      for (const meaning of (entry.meanings || []).slice(0,3)) {
        const definition = meaning.definitions?.[0]?.definition;
        if (definition) defs.push({pos:meaning.partOfSpeech || 'Meaning', definition});
      }
      $('.et-defs').innerHTML = defs.map((d, index) =>
        `<div class="et-defrow"><span class="et-pos">${escapeHtml(d.pos)}</span><span class="et-definition" data-definition-index="${index}">翻译中…</span></div>`
      ).join('');

      // Dictionary definitions are English source text. Translate them into
      // the currently selected target language before showing them to readers.
      await Promise.all(defs.map(async (definition, index) => {
        try {
          const translated = await raceAbort(
            chrome.runtime.sendMessage({
              kind: 'translate',
              text: definition.definition.slice(0, MAX_QUERY_CHARS),
              lang: context.targetLang
            }),
            request.controller.signal
          );
          if (!requestManager.isVisible(request)) return;
          const target = card.querySelector('[data-definition-index="' + index + '"]');
          if (!target) return;
          target.textContent = translated && translated.ok && translated.text
            ? translated.text
            : '释义翻译暂不可用';
        } catch (_) {
          if (!requestManager.isVisible(request)) return;
          const target = card.querySelector('[data-definition-index="' + index + '"]');
          if (target) target.textContent = '释义翻译暂不可用';
        }
      }));
    } catch (_) {
      // Dictionary is optional; a failed lookup must not affect translation.
    } finally {
      clearTimeout(timer);
      requestManager.finish(request);
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  $('.et-select').addEventListener('change', async e => {
    targetLang = e.target.value;
    if (!selectedText) return;
    currentContext = requestManager.updateTargetLang(targetLang);
    if (!currentContext) return;
    $('.et-result').textContent = 'Translating…';
    $('.et-phonetic-text').textContent = '';
    $('.et-inline-pron').style.display = 'none';
    $('[data-ipa="en-GB"]').textContent = '/ — /';
    $('[data-ipa="en-US"]').textContent = '/ — /';
    $('.et-defs').innerHTML = '';
    const context = currentContext;
    const translationTask = translate(context);
    if (isDictionaryCandidate(context.selectedText)) lookupWord(context);
    await translationTask;
  });
  card.querySelector('[data-action="close"]').addEventListener('click', () => closePopup(true));
  card.querySelector('[data-action="pin"]').addEventListener('click', e => {
    pinned = !pinned;
    popupState = pinned ? 'pinned' : 'open';
    e.currentTarget.style.opacity = pinned ? '1' : '.65';
    e.currentTarget.title = pinned ? 'Unpin popup' : 'Keep popup open';
    e.currentTarget.setAttribute('aria-pressed', String(pinned));
  });
  function setPronunciationStatus(message) {
    $('.et-status').textContent = message;
  }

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

  async function playPronunciation(button) {
    const locale = button.dataset.voice;
    const accentName = locale === 'en-GB' ? '英式' : '美式';
    const audioUrl = button.dataset.audioUrl || '';
    if (activeAudio) { activeAudio.pause(); activeAudio = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();

    if (audioUrl) {
      try {
        setPronunciationStatus('正在加载' + accentName + '原生发音…');
        const blobUrl = await getPronunciationBlobUrl(audioUrl);
        const audio = new Audio(blobUrl);
        activeAudio = audio;
        audio.playbackRate = 0.78;
        audio.addEventListener('ended', () => { if (activeAudio === audio) activeAudio = null; }, { once: true });
        await audio.play();
        setPronunciationStatus('正在播放' + accentName + '词典原生音频（慢速）');
        return;
      } catch (_) {
        setPronunciationStatus(accentName + '词典音频加载失败，请稍后重试');
        return;
      }
    }

    const voice = findExactVoice(locale);
    if (!voice) {
      setPronunciationStatus('暂无可验证的' + accentName + '音频或系统语音');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(selectedText);
    utterance.lang = locale;
    utterance.voice = voice;
    utterance.rate = 0.78;
    utterance.onstart = () => setPronunciationStatus('正在播放' + accentName + '系统语音（慢速）');
    utterance.onerror = () => setPronunciationStatus(accentName + '系统语音播放失败');
    window.speechSynthesis.speak(utterance);
  }

  card.querySelectorAll('[data-voice]').forEach(button => {
    button.addEventListener('click', () => { void playPronunciation(button); });
  });
  // The IPA-line speaker is an alias for the existing British pronunciation
  // control, so both entry points share the exact same accent audio and player.
  $('.et-inline-pron').addEventListener('click', () => {
    const britishButton = card.querySelector('[data-voice="en-GB"]');
    if (britishButton) void playPronunciation(britishButton);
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
