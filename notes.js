(() => {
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
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const els = {
    pageTitle: document.getElementById('page-title'),
    pageSubtitle: document.getElementById('page-subtitle'),
    btnSaydenStatus: document.getElementById('btn-sayden-status'),
    saydenDot: document.getElementById('sayden-dot'),
    saydenStatusText: document.getElementById('sayden-status-text'),
    legacyBanner: document.getElementById('legacy-banner'),
    legacyBannerText: document.getElementById('legacy-banner-text'),
    btnImportLegacy: document.getElementById('btn-import-legacy'),
    feedbackBanner: document.getElementById('feedback-banner'),
    searchInput: document.getElementById('search-input'),
    filterKind: document.getElementById('filter-kind'),
    filterLang: document.getElementById('filter-lang'),
    filterSync: document.getElementById('filter-sync'),
    checkAll: document.getElementById('check-all'),
    labelSelectAll: document.getElementById('label-select-all'),
    selectedCount: document.getElementById('selected-count'),
    btnSyncSelected: document.getElementById('btn-sync-selected'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnDeleteSelected: document.getElementById('btn-delete-selected'),
    notesList: document.getElementById('notes-list'),
    settingsModal: document.getElementById('settings-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalDesc: document.getElementById('modal-desc'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    cfgHost: document.getElementById('cfg-host'),
    cfgPort: document.getElementById('cfg-port'),
    cfgToken: document.getElementById('cfg-token'),
    cfgContext: document.getElementById('cfg-context'),
    cfgUrl: document.getElementById('cfg-url'),
    cfgTestResult: document.getElementById('cfg-test-result'),
    btnTestSayden: document.getElementById('btn-test-sayden'),
    btnSaveSettings: document.getElementById('btn-save-settings')
  };

  let visibleNotes = [];
  const selectedIds = new Set();
  let currentConfig = { host: '127.0.0.1', port: 47821, token: '', captureContext: true, captureUrl: true };
  let searchTimer = null;
  let activeAudio = null;
  const audioCache = new Map();

  function applyLocale() {
    document.title = t('notesPageDocumentTitle', 'ET Notes — Sync to Sayden');
    els.pageTitle.textContent = t('notesPageTitle', 'ET Notes');
    els.pageSubtitle.textContent = t('notesPageSubtitle', 'Collect from any webpage, search locally, and multi-select sync to Sayden.');
    els.searchInput.placeholder = t('searchPlaceholder', 'Search words, sentences, translations, context, notes…');
    els.filterKind.options[0].textContent = t('filterKindAll', 'All types');
    els.filterKind.options[1].textContent = t('filterKindWord', 'Words');
    els.filterKind.options[2].textContent = t('filterKindSentence', 'Sentences');
    els.filterLang.options[0].textContent = t('filterLangAll', 'All languages');
    els.filterLang.options[1].textContent = t('filterLangEnRelated', 'English-related (Sayden)');
    els.filterSync.options[0].textContent = t('filterSyncAll', 'All sync states');
    els.filterSync.options[1].textContent = t('statusUnsynced', 'Unsynced');
    els.filterSync.options[2].textContent = t('statusSyncedToSayden', 'Synced to Sayden');
    els.filterSync.options[3].textContent = t('statusFailed', 'Sync failed');
    els.labelSelectAll.textContent = t('selectAll', 'Select all');
    els.btnExportJson.textContent = t('exportSaydenJson', 'Export .sayden-et.json');
    els.btnDeleteSelected.textContent = t('deleteSelected', 'Delete');
    els.btnImportLegacy.textContent = t('importNow', 'Import now');
    els.modalTitle.textContent = t('saydenModalTitle', 'Sayden Local Connection');
    els.modalDesc.textContent = t('saydenModalDesc', 'Connect ET to your local Sayden desktop app (127.0.0.1) to push selected notes for multi-word course creation.');
    document.getElementById('label-host').textContent = t('labelHost', 'Local host');
    document.getElementById('label-port').textContent = t('labelPort', 'Port');
    document.getElementById('label-token').textContent = t('labelToken', 'Sayden Pairing Token');
    els.cfgToken.placeholder = t('tokenPlaceholder', 'Paste token from Sayden Settings → Browser Sync');
    document.getElementById('label-capture-context').textContent = t('labelCaptureContext', 'Capture surrounding context sentence when saving');
    document.getElementById('label-capture-url').textContent = t('labelCaptureUrl', 'Capture source webpage URL when saving');
    els.btnTestSayden.textContent = t('authorizeAndTest', 'Authorize & Test Connection');
    els.btnSaveSettings.textContent = t('saveSettings', 'Save Settings');
  }

  function showFeedback(message, type = 'info') {
    els.feedbackBanner.textContent = message;
    els.feedbackBanner.className = `banner ${type === 'ok' ? 'ok' : type === 'err' ? 'err' : ''}`;
    els.feedbackBanner.classList.remove('hidden');
  }

  function formatDate(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleString();
    } catch (_) {
      return '';
    }
  }

  function errorMessageForSayden(code) {
    switch (code) {
      case 'missing_token': return t('saydenErrMissingToken', 'Please configure your Sayden Pairing Token in Sayden Connection Settings first.');
      case 'auth': return t('saydenErrAuth', 'Sayden rejected the Pairing Token (401). Please check or regenerate the token in Sayden Settings.');
      case 'offline': return t('saydenErrOffline', 'Could not reach Sayden locally. Make sure the Sayden desktop app is running with Browser Sync enabled, or export .sayden-et.json.');
      case 'timeout': return t('saydenErrTimeout', 'Connection to local Sayden timed out. Please try again.');
      case 'permission_denied': return t('saydenErrPermission', 'Localhost access permission was not granted. Please allow http://127.0.0.1/* to sync directly.');
      case 'invalid_config': return t('saydenErrInvalidConfig', 'Invalid Sayden host or port. Only 127.0.0.1 / localhost (ports 1024–65535) are allowed.');
      default: return t('saydenErrGeneric', 'Sync to Sayden failed. You can retry or export .sayden-et.json for manual import.');
    }
  }

  async function ensureLocalhostPermission(host) {
    if (!chrome || !chrome.permissions) return true;
    const origin = `http://${host === 'localhost' ? 'localhost' : '127.0.0.1'}/*`;
    try {
      const has = await chrome.permissions.contains({ origins: [origin] });
      if (has) return true;
      return await chrome.permissions.request({ origins: [origin] });
    } catch (_) {
      return false;
    }
  }

  function updateBulkControls() {
    const visibleIds = visibleNotes.map(n => n.id);
    for (const id of Array.from(selectedIds)) {
      if (!visibleIds.includes(id)) selectedIds.delete(id);
    }
    const count = selectedIds.size;
    els.selectedCount.textContent = count > 0 ? t('selectedCount', `(${count} selected)`, [String(count)]) : '';
    els.checkAll.checked = visibleIds.length > 0 && count === visibleIds.length;
    els.checkAll.indeterminate = count > 0 && count < visibleIds.length;
    els.btnSyncSelected.disabled = count === 0;
    els.btnDeleteSelected.disabled = count === 0;
    els.btnSyncSelected.textContent = count > 0
      ? t('syncSelectedWithCount', `Sync Selected to Sayden (${count})`, [String(count)])
      : t('syncSelected', 'Sync Selected to Sayden');
  }

  function renderNotes() {
    updateBulkControls();
    if (!visibleNotes.length) {
      els.notesList.innerHTML = `
        <div class="empty-state">
          <h3>${escapeHtml(t('emptyNotesTitle', 'No saved notes found'))}</h3>
          <p>${escapeHtml(t('emptyNotesDesc', 'Select any text on a webpage, open the ET translation card, and click ☆ to collect it here.'))}</p>
        </div>`;
      return;
    }

    els.notesList.innerHTML = visibleNotes.map(note => {
      const checked = selectedIds.has(note.id);
      const syncStatus = (note.sync && note.sync.status) || 'unsynced';
      const syncBadge = syncStatus === 'synced'
        ? `<span class="badge synced">${escapeHtml(t('statusSyncedToSayden', 'Synced to Sayden'))}</span>`
        : syncStatus === 'failed'
          ? `<span class="badge failed" title="${escapeHtml((note.sync && note.sync.lastError) || '')}">${escapeHtml(t('statusFailed', 'Sync failed'))}</span>`
          : `<span class="badge">${escapeHtml(t('statusUnsynced', 'Unsynced'))}</span>`;
      const kindBadge = note.kind === 'word'
        ? `<span class="badge kind-word">${escapeHtml(t('kindWord', 'Word'))}</span>`
        : `<span class="badge kind-sentence">${escapeHtml(t('kindSentence', 'Sentence'))}</span>`;
      const langBadge = `<span class="badge">${escapeHtml(`${note.sourceLang} → ${note.targetLang}`)}</span>`;
      const pronBtn = note.sourceLang === 'en'
        ? `<button class="pron-btn" type="button" data-action="pronounce" data-id="${escapeHtml(note.id)}" title="${escapeHtml(t('playBritishAudio', 'Play British pronunciation'))}" aria-label="${escapeHtml(t('playBritishAudio', 'Play British pronunciation'))}">🔊</button>`
        : '';
      const defsHtml = Array.isArray(note.definitions) && note.definitions.length
        ? `<div class="note-defs">${note.definitions.map(d => `<div class="note-def"><span class="note-pos">${escapeHtml(d.pos)}</span><span>${escapeHtml(d.meaning)}</span></div>`).join('')}</div>`
        : '';
      const contextHtml = note.contextSentence
        ? `<div class="note-context">${escapeHtml(note.contextSentence)}</div>`
        : '';
      const sourceLink = note.sourcePage && note.sourcePage.url
        ? `<a href="${escapeHtml(note.sourcePage.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(note.sourcePage.title || note.sourcePage.domain || note.sourcePage.url)}</a>`
        : `<span>${escapeHtml((note.sourcePage && (note.sourcePage.title || note.sourcePage.domain)) || '')}</span>`;

      return `
        <article class="note-card ${checked ? 'selected' : ''}" data-note-id="${escapeHtml(note.id)}">
          <input class="note-check" type="checkbox" data-action="select" data-id="${escapeHtml(note.id)}" ${checked ? 'checked' : ''} aria-label="${escapeHtml(note.sourceText)}">
          <div>
            <div class="note-head">
              <div class="note-badges">${kindBadge}${langBadge}${syncBadge}</div>
              <div class="card-ops">
                <button class="link-btn" type="button" data-action="sync-one" data-id="${escapeHtml(note.id)}">${escapeHtml(t('syncOne', 'Sync'))}</button>
                <button class="link-btn danger" type="button" data-action="delete-one" data-id="${escapeHtml(note.id)}">${escapeHtml(t('deleteOne', 'Delete'))}</button>
              </div>
            </div>
            <div class="note-source-row">
              <span class="note-source">${escapeHtml(note.sourceText)}</span>
              ${note.phonetic ? `<span class="note-ipa">${escapeHtml(note.phonetic)}</span>` : ''}
              ${pronBtn}
            </div>
            <div class="note-translation">${escapeHtml(note.translatedText || '—')}</div>
            ${defsHtml}
            ${contextHtml}
            <div class="note-memo-row">
              <input class="note-memo" type="text" data-action="memo" data-id="${escapeHtml(note.id)}" value="${escapeHtml(note.userNote || '')}" placeholder="${escapeHtml(t('memoPlaceholder', 'Add a personal note…'))}">
            </div>
            <div class="note-meta">
              <div>${sourceLink}</div>
              <div>${escapeHtml(formatDate(note.createdAt))}</div>
            </div>
          </div>
        </article>`;
    }).join('');
  }

  async function loadNotes() {
    const filters = {
      q: els.searchInput.value,
      kind: els.filterKind.value,
      langFilter: els.filterLang.value,
      syncStatus: els.filterSync.value
    };
    const res = await chrome.runtime.sendMessage({ kind: 'noteList', filters });
    if (!res || !res.ok) {
      showFeedback(t('loadNotesFailed', 'Unable to load saved notes.'), 'err');
      return;
    }
    visibleNotes = res.notes || [];
    if (res.legacyCount > 0) {
      els.legacyBannerText.textContent = t('legacyBannerText', `Found ${res.legacyCount} legacy saved words from earlier ET versions.`, [String(res.legacyCount)]);
      els.legacyBanner.classList.remove('hidden');
    } else {
      els.legacyBanner.classList.add('hidden');
    }
    renderNotes();
  }

  async function refreshSaydenHeader() {
    const cfgRes = await chrome.runtime.sendMessage({ kind: 'saydenGetConfig' });
    if (cfgRes && cfgRes.ok && cfgRes.config) {
      currentConfig = cfgRes.config;
    }
    if (!currentConfig.token) {
      els.saydenDot.className = 'dot warn';
      els.saydenStatusText.textContent = t('saydenNotConfigured', 'Connect Sayden');
      return;
    }
    const origin = `http://${currentConfig.host === 'localhost' ? 'localhost' : '127.0.0.1'}/*`;
    const hasPerm = chrome.permissions ? await chrome.permissions.contains({ origins: [origin] }) : true;
    if (!hasPerm) {
      els.saydenDot.className = 'dot warn';
      els.saydenStatusText.textContent = t('saydenNeedAuth', 'Sayden (Authorize)');
      return;
    }
    const health = await chrome.runtime.sendMessage({ kind: 'saydenHealth' });
    if (health && health.ok) {
      els.saydenDot.className = 'dot ok';
      els.saydenStatusText.textContent = t('saydenConnected', `Sayden Connected${health.version ? ` v${health.version}` : ''}`, [health.version || '']);
    } else {
      els.saydenDot.className = 'dot err';
      els.saydenStatusText.textContent = t('saydenOffline', 'Sayden Offline');
    }
  }

  async function syncIds(ids) {
    if (!ids.length) return;
    if (!currentConfig.token) {
      openSettingsModal();
      showFeedback(errorMessageForSayden('missing_token'), 'err');
      return;
    }
    const granted = await ensureLocalhostPermission(currentConfig.host);
    if (!granted) {
      showFeedback(errorMessageForSayden('permission_denied'), 'err');
      return;
    }
    els.btnSyncSelected.disabled = true;
    try {
      const res = await chrome.runtime.sendMessage({ kind: 'saydenSync', noteIds: ids });
      if (!res || !res.ok) {
        showFeedback(errorMessageForSayden(res && res.code), 'err');
        await refreshSaydenHeader();
        return;
      }
      showFeedback(
        t('syncSuccessSummary', `Synced ${res.synced} item(s) to Sayden${res.skipped ? `, ${res.skipped} skipped` : ''}${res.failed ? `, ${res.failed} failed` : ''}.`, [String(res.synced), String(res.skipped), String(res.failed)]),
        res.failed ? 'err' : 'ok'
      );
      await loadNotes();
      await refreshSaydenHeader();
    } finally {
      updateBulkControls();
    }
  }

  function exportSaydenJson() {
    const targetNotes = selectedIds.size > 0
      ? visibleNotes.filter(n => selectedIds.has(n.id))
      : visibleNotes;
    if (!targetNotes.length) {
      showFeedback(t('nothingToExport', 'No notes available to export.'), 'err');
      return;
    }
    const batch = window.ETNotesStore.buildSaydenBatch(targetNotes);
    const blob = new Blob([JSON.stringify(batch, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `et-notes-${new Date().toISOString().slice(0, 10)}.sayden-et.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showFeedback(t('exportSuccess', `Exported ${targetNotes.length} note(s) as .sayden-et.json for Sayden import.`, [String(targetNotes.length)]), 'ok');
  }

  async function playNoteAudio(note) {
    if (activeAudio) { activeAudio.pause(); activeAudio = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (note.audioUrl) {
      try {
        let blobUrl = audioCache.get(note.audioUrl);
        if (!blobUrl) {
          const response = await chrome.runtime.sendMessage({ kind: 'pronunciationAudio', url: note.audioUrl });
          if (response && response.ok && response.audioBase64) {
            const binary = atob(response.audioBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            blobUrl = URL.createObjectURL(new Blob([bytes], { type: response.mimeType || 'audio/mpeg' }));
            audioCache.set(note.audioUrl, blobUrl);
          }
        }
        if (blobUrl) {
          const audio = new Audio(blobUrl);
          activeAudio = audio;
          audio.playbackRate = 0.78;
          audio.addEventListener('ended', () => { if (activeAudio === audio) activeAudio = null; }, { once: true });
          await audio.play();
          return;
        }
      } catch (_) {}
    }
    if (!window.speechSynthesis) return;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.toLowerCase() === 'en-gb') ||
      voices.find(v => v.lang.toLowerCase().startsWith('en-gb-')) || null;
    if (!voice) return;
    const utterance = new SpeechSynthesisUtterance(note.sourceText);
    utterance.lang = 'en-GB';
    utterance.voice = voice;
    utterance.rate = 0.78;
    window.speechSynthesis.speak(utterance);
  }

  function openSettingsModal() {
    els.cfgHost.value = currentConfig.host || '127.0.0.1';
    els.cfgPort.value = String(currentConfig.port || 47821);
    els.cfgToken.value = currentConfig.token || '';
    els.cfgContext.checked = currentConfig.captureContext !== false;
    els.cfgUrl.checked = currentConfig.captureUrl !== false;
    els.cfgTestResult.classList.add('hidden');
    els.settingsModal.classList.remove('hidden');
  }

  function closeSettingsModal() {
    els.settingsModal.classList.add('hidden');
    if (window.location.hash === '#settings') {
      history.replaceState(null, '', window.location.pathname);
    }
  }

  function readModalConfig() {
    return {
      host: els.cfgHost.value,
      port: Number.parseInt(els.cfgPort.value, 10) || 47821,
      token: els.cfgToken.value.trim(),
      captureContext: els.cfgContext.checked,
      captureUrl: els.cfgUrl.checked
    };
  }

  els.searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => void loadNotes(), 150);
  });
  els.filterKind.addEventListener('change', () => void loadNotes());
  els.filterLang.addEventListener('change', () => void loadNotes());
  els.filterSync.addEventListener('change', () => void loadNotes());

  els.checkAll.addEventListener('change', () => {
    if (els.checkAll.checked) {
      for (const note of visibleNotes) selectedIds.add(note.id);
    } else {
      selectedIds.clear();
    }
    renderNotes();
  });

  els.btnSyncSelected.addEventListener('click', () => void syncIds(Array.from(selectedIds)));
  els.btnExportJson.addEventListener('click', exportSaydenJson);

  els.btnDeleteSelected.addEventListener('click', async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    if (!window.confirm(t('confirmDeleteMany', `Delete ${ids.length} selected note(s)?`, [String(ids.length)]))) return;
    await chrome.runtime.sendMessage({ kind: 'noteDelete', ids });
    selectedIds.clear();
    await loadNotes();
  });

  els.btnImportLegacy.addEventListener('click', async () => {
    const res = await chrome.runtime.sendMessage({ kind: 'noteImportLegacy' });
    if (res && res.ok) {
      showFeedback(t('legacyImportDone', `Imported ${res.imported} legacy word(s) (${res.skipped} skipped).`, [String(res.imported), String(res.skipped)]), 'ok');
      await loadNotes();
    }
  });

  els.notesList.addEventListener('change', async e => {
    const target = e.target;
    if (target.matches('[data-action="select"]')) {
      const id = target.dataset.id;
      if (target.checked) selectedIds.add(id);
      else selectedIds.delete(id);
      const cardEl = target.closest('.note-card');
      if (cardEl) cardEl.classList.toggle('selected', target.checked);
      updateBulkControls();
    } else if (target.matches('[data-action="memo"]')) {
      const id = target.dataset.id;
      await chrome.runtime.sendMessage({ kind: 'noteUpdate', id, userNote: target.value });
    }
  });

  els.notesList.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'sync-one') {
      await syncIds([id]);
    } else if (action === 'delete-one') {
      await chrome.runtime.sendMessage({ kind: 'noteDelete', id });
      selectedIds.delete(id);
      await loadNotes();
    } else if (action === 'pronounce') {
      const note = visibleNotes.find(n => n.id === id);
      if (note) void playNoteAudio(note);
    }
  });

  els.btnSaydenStatus.addEventListener('click', openSettingsModal);
  els.btnCloseModal.addEventListener('click', closeSettingsModal);
  els.settingsModal.addEventListener('click', e => {
    if (e.target === els.settingsModal) closeSettingsModal();
  });

  els.btnTestSayden.addEventListener('click', async () => {
    const draft = readModalConfig();
    const granted = await ensureLocalhostPermission(draft.host);
    els.cfgTestResult.classList.remove('hidden', 'ok', 'err');
    if (!granted) {
      els.cfgTestResult.classList.add('err');
      els.cfgTestResult.textContent = errorMessageForSayden('permission_denied');
      return;
    }
    const res = await chrome.runtime.sendMessage({ kind: 'saydenHealth', config: draft });
    if (res && res.ok) {
      els.cfgTestResult.classList.add('ok');
      els.cfgTestResult.textContent = t('saydenTestOk', `Connected to Sayden${res.version ? ` v${res.version}` : ''} (protocol v${res.protocolVersion || 1}).`, [res.version || '', String(res.protocolVersion || 1)]);
    } else {
      els.cfgTestResult.classList.add('err');
      els.cfgTestResult.textContent = errorMessageForSayden(res && res.code);
    }
  });

  els.btnSaveSettings.addEventListener('click', async () => {
    const draft = readModalConfig();
    const res = await chrome.runtime.sendMessage({ kind: 'saydenSaveConfig', config: draft });
    if (res && res.ok) {
      currentConfig = res.config;
      closeSettingsModal();
      showFeedback(t('settingsSaved', 'Sayden connection settings saved.'), 'ok');
      await refreshSaydenHeader();
    }
  });

  applyLocale();
  void (async () => {
    await refreshSaydenHeader();
    await loadNotes();
    if (window.location.hash === '#settings') openSettingsModal();
  })();
})();
