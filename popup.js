(() => {
  function t(key, fallback) {
    try {
      const value = chrome && chrome.i18n && typeof chrome.i18n.getMessage === 'function'
        ? chrome.i18n.getMessage(key)
        : '';
      return value || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function statusMeta(note) {
    const status = (note.sync && note.sync.status) || 'unsynced';
    if (status === 'synced') return { cls: 'synced', label: t('statusSynced', 'Synced') };
    if (status === 'failed') return { cls: 'failed', label: t('statusFailed', 'Failed') };
    return { cls: '', label: t('statusUnsynced', 'Unsynced') };
  }

  function applyLocale() {
    document.getElementById('popup-title').textContent = t('popupTitle', 'ET Notes');
    document.getElementById('popup-subtitle').textContent = t('popupSubtitle', 'Select · Translate · Collect');
    document.getElementById('label-total').textContent = t('statTotal', 'Saved notes');
    document.getElementById('label-pending').textContent = t('statPending', 'Pending Sayden sync');
    document.getElementById('label-recent').textContent = t('recentSaves', 'Recent saves');
    document.getElementById('btn-open-notes').textContent = t('openNotesHub', 'Open Notes & Sync to Sayden');
    document.getElementById('btn-open-settings').textContent = t('saydenSettings', 'Sayden Connection Settings');
  }

  async function render() {
    const listEl = document.getElementById('recent-list');
    try {
      const res = await chrome.runtime.sendMessage({ kind: 'noteList', filters: {} });
      if (!res || !res.ok) throw new Error('load failed');
      const stats = res.stats || { total: 0, unsynced: 0, failed: 0 };
      document.getElementById('stat-total').textContent = String(stats.total || 0);
      document.getElementById('stat-pending').textContent = String((stats.unsynced || 0) + (stats.failed || 0));

      const recent = (res.notes || []).slice(0, 5);
      if (!recent.length) {
        listEl.innerHTML = `<div class="empty">${escapeHtml(t('popupEmpty', 'No notes yet. Select text on any webpage and click ☆ on the ET card.'))}</div>`;
        return;
      }
      listEl.innerHTML = recent.map(note => {
        const meta = statusMeta(note);
        return `
          <div class="item">
            <div class="item-top">
              <span class="item-src">${escapeHtml(note.sourceText)}</span>
              <span class="badge ${meta.cls}">${escapeHtml(meta.label)}</span>
            </div>
            <div class="item-tr">${escapeHtml(note.translatedText || '—')}</div>
          </div>`;
      }).join('');
    } catch (_) {
      listEl.innerHTML = `<div class="empty">${escapeHtml(t('loadNotesFailed', 'Unable to load saved notes.'))}</div>`;
    }
  }

  document.getElementById('btn-open-notes').addEventListener('click', () => {
    void chrome.runtime.sendMessage({ kind: 'openNotesPage' });
    window.close();
  });

  document.getElementById('btn-open-settings').addEventListener('click', () => {
    void chrome.runtime.sendMessage({ kind: 'openNotesPage', hash: '#settings' });
    window.close();
  });

  applyLocale();
  void render();
})();
