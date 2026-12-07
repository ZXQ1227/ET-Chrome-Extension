(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ETNotesStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DB_NAME = 'et_notes_db';
  const DB_VERSION = 1;
  const NOTES_STORE = 'notes';
  const MAX_SOURCE_CHARS = 1800;
  const MAX_TRANSLATION_CHARS = 4000;
  const MAX_CONTEXT_CHARS = 300;
  const MAX_NOTE_CHARS = 1000;
  const SUPPORTED_LANGUAGES = new Set(['en', 'zh-CN', 'ja', 'ko', 'fr', 'de', 'es']);
  const DICTIONARY_WORD_RE = /^[a-zA-Z][a-zA-Z'-]{0,60}$/;

  function normalizeText(text) {
    return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
  }

  function truncate(text, max) {
    const clean = typeof text === 'string' ? text.trim() : '';
    return clean.length > max ? clean.slice(0, max) : clean;
  }

  function makeDedupeKey(sourceLang, targetLang, sourceText) {
    const sl = SUPPORTED_LANGUAGES.has(sourceLang) ? sourceLang : 'en';
    const tl = SUPPORTED_LANGUAGES.has(targetLang) ? targetLang : 'zh-CN';
    const norm = normalizeText(sourceText).slice(0, MAX_SOURCE_CHARS).toLowerCase();
    return `${sl}:${tl}:${norm}`;
  }

  function classifyKind(sourceLang, sourceText) {
    const clean = normalizeText(sourceText);
    if (!clean) return 'sentence';
    if (sourceLang === 'en') {
      if (DICTIONARY_WORD_RE.test(clean)) return 'word';
      const words = clean.split(' ');
      if (words.length <= 3 && clean.length <= 48 && !/[.!?;:。！？]/.test(clean)) {
        return 'word';
      }
      return 'sentence';
    }
    return clean.length <= 16 && !/[.!?;:,，。！？]/.test(clean) ? 'word' : 'sentence';
  }

  function sanitizeDefinitions(definitions) {
    if (!Array.isArray(definitions)) return [];
    const out = [];
    for (const item of definitions.slice(0, 5)) {
      if (!item || typeof item !== 'object') continue;
      const pos = truncate(item.pos || '', 40);
      const meaning = truncate(item.meaning || item.definition || '', 300);
      if (meaning) out.push({ pos: pos || 'meaning', meaning });
    }
    return out;
  }

  function sanitizeSourcePage(sourcePage) {
    if (!sourcePage || typeof sourcePage !== 'object') {
      return { title: '', url: '', domain: '' };
    }
    const title = truncate(sourcePage.title || '', 200);
    let url = '';
    let domain = '';
    if (typeof sourcePage.url === 'string' && sourcePage.url.trim()) {
      try {
        const parsed = new URL(sourcePage.url.trim());
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          url = parsed.href.slice(0, 1000);
          domain = parsed.hostname;
        }
      } catch (_) {}
    }
    if (!domain && typeof sourcePage.domain === 'string') {
      domain = truncate(sourcePage.domain, 120);
    }
    return { title, url, domain };
  }

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `note_${crypto.randomUUID()}`;
    }
    return `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function createNoteRecord(input = {}, now = Date.now()) {
    const sourceLang = SUPPORTED_LANGUAGES.has(input.sourceLang) ? input.sourceLang : 'en';
    const targetLang = SUPPORTED_LANGUAGES.has(input.targetLang) && input.targetLang !== sourceLang
      ? input.targetLang
      : (sourceLang === 'en' ? 'zh-CN' : 'en');
    const sourceText = truncate(normalizeText(input.sourceText || ''), MAX_SOURCE_CHARS);
    if (!sourceText) return null;

    const translatedText = truncate(input.translatedText || '', MAX_TRANSLATION_CHARS);
    const dedupeKey = makeDedupeKey(sourceLang, targetLang, sourceText);
    const kind = input.kind === 'word' || input.kind === 'sentence'
      ? input.kind
      : classifyKind(sourceLang, sourceText);

    return {
      id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : generateId(),
      dedupeKey,
      kind,
      sourceLang,
      targetLang,
      sourceText,
      translatedText,
      phonetic: truncate(input.phonetic || '', 120),
      audioUrl: typeof input.audioUrl === 'string' && input.audioUrl.startsWith('https://')
        ? input.audioUrl.slice(0, 500)
        : '',
      definitions: sanitizeDefinitions(input.definitions),
      contextSentence: truncate(normalizeText(input.contextSentence || ''), MAX_CONTEXT_CHARS),
      sourcePage: sanitizeSourcePage(input.sourcePage),
      userNote: truncate(input.userNote || '', MAX_NOTE_CHARS),
      sync: {
        status: 'unsynced',
        saydenId: '',
        lastSyncedAt: null,
        lastError: ''
      },
      createdAt: typeof input.createdAt === 'number' ? input.createdAt : now,
      updatedAt: now
    };
  }

  function filterNotes(notes, filters = {}) {
    const q = normalizeText(filters.q || '').toLowerCase();
    const kind = filters.kind || 'all';
    const langFilter = filters.langFilter || 'all';
    const syncStatus = filters.syncStatus || 'all';
    const domain = normalizeText(filters.domain || '').toLowerCase();

    return notes.filter(note => {
      if (!note) return false;
      if (kind !== 'all' && note.kind !== kind) return false;
      if (syncStatus !== 'all') {
        const status = (note.sync && note.sync.status) || 'unsynced';
        if (status !== syncStatus) return false;
      }
      if (langFilter === 'en-related') {
        if (note.sourceLang !== 'en' && note.targetLang !== 'en') return false;
      } else if (langFilter !== 'all' && langFilter.includes('->')) {
        const [sl, tl] = langFilter.split('->');
        if (note.sourceLang !== sl || note.targetLang !== tl) return false;
      }
      if (domain && (!note.sourcePage || (note.sourcePage.domain || '').toLowerCase() !== domain)) {
        return false;
      }
      if (q) {
        const haystack = [
          note.sourceText,
          note.translatedText,
          note.phonetic,
          note.contextSentence,
          note.userNote,
          note.sourcePage && note.sourcePage.title,
          note.sourcePage && note.sourcePage.domain,
          ...(Array.isArray(note.definitions) ? note.definitions.map(d => d.meaning) : [])
        ].filter(Boolean).join('\n').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  function buildSaydenBatch(notes, batchId) {
    const id = batchId || `et_batch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const items = (Array.isArray(notes) ? notes : []).filter(Boolean).map(note => ({
      etId: note.id,
      kind: note.kind === 'word' ? 'word' : 'sentence',
      sourceLang: note.sourceLang,
      targetLang: note.targetLang,
      sourceText: note.sourceText,
      translatedText: note.translatedText || '',
      phonetic: note.phonetic || '',
      audioUrl: note.audioUrl || '',
      definitions: sanitizeDefinitions(note.definitions),
      contextSentence: note.contextSentence || '',
      sourcePage: {
        title: (note.sourcePage && note.sourcePage.title) || '',
        url: (note.sourcePage && note.sourcePage.url) || ''
      },
      userNote: note.userNote || '',
      collectedAt: note.createdAt || Date.now()
    }));
    return {
      schemaVersion: 1,
      sourceApp: 'et-chrome-extension',
      batchId: id,
      items
    };
  }

  function createMemoryBackend(initial = []) {
    const map = new Map();
    for (const item of initial) {
      if (item && item.id) map.set(item.id, structuredClone(item));
    }
    return {
      async getAll() {
        return Array.from(map.values(), item => structuredClone(item));
      },
      async getById(id) {
        const item = map.get(id);
        return item ? structuredClone(item) : null;
      },
      async getByDedupeKey(dedupeKey) {
        for (const item of map.values()) {
          if (item.dedupeKey === dedupeKey) return structuredClone(item);
        }
        return null;
      },
      async put(note) {
        map.set(note.id, structuredClone(note));
        return structuredClone(note);
      },
      async remove(id) {
        return map.delete(id);
      },
      async bulkRemove(ids) {
        let count = 0;
        for (const id of ids) {
          if (map.delete(id)) count++;
        }
        return count;
      }
    };
  }

  function createIndexedDbBackend(idb = typeof indexedDB !== 'undefined' ? indexedDB : null) {
    let dbPromise = null;

    function openDb() {
      if (!idb) return Promise.reject(new Error('IndexedDB unavailable'));
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        const request = idb.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = event => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(NOTES_STORE)) {
            const store = db.createObjectStore(NOTES_STORE, { keyPath: 'id' });
            store.createIndex('dedupeKey', 'dedupeKey', { unique: true });
            store.createIndex('createdAt', 'createdAt', { unique: false });
            store.createIndex('kind', 'kind', { unique: false });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
          dbPromise = null;
          reject(request.error || new Error('Failed to open IndexedDB'));
        };
      });
      return dbPromise;
    }

    function runTx(mode, work) {
      return openDb().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction(NOTES_STORE, mode);
        const store = tx.objectStore(NOTES_STORE);
        let result;
        try {
          result = work(store, tx);
        } catch (err) {
          reject(err);
          return;
        }
        tx.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
      }));
    }

    return {
      async getAll() {
        return runTx('readonly', store => store.getAll());
      },
      async getById(id) {
        const result = await runTx('readonly', store => store.get(id));
        return result || null;
      },
      async getByDedupeKey(dedupeKey) {
        const result = await runTx('readonly', store => store.index('dedupeKey').get(dedupeKey));
        return result || null;
      },
      async put(note) {
        await runTx('readwrite', store => store.put(note));
        return note;
      },
      async remove(id) {
        const existing = await this.getById(id);
        if (!existing) return false;
        await runTx('readwrite', store => store.delete(id));
        return true;
      },
      async bulkRemove(ids) {
        const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
        if (!list.length) return 0;
        let count = 0;
        await runTx('readwrite', store => {
          for (const id of list) {
            store.delete(id);
            count++;
          }
        });
        return count;
      }
    };
  }

  function createNotesService(backend) {
    const store = backend || (typeof indexedDB !== 'undefined' ? createIndexedDbBackend() : createMemoryBackend());

    async function findByContext(sourceLang, targetLang, sourceText) {
      const clean = normalizeText(sourceText);
      if (!clean) return null;
      return store.getByDedupeKey(makeDedupeKey(sourceLang, targetLang, clean));
    }

    async function saveNote(input, now = Date.now()) {
      const candidate = createNoteRecord(input, now);
      if (!candidate) return { ok: false, code: 'empty' };
      const existing = await store.getByDedupeKey(candidate.dedupeKey);
      if (existing) {
        const merged = {
          ...existing,
          translatedText: candidate.translatedText || existing.translatedText,
          phonetic: candidate.phonetic || existing.phonetic,
          audioUrl: candidate.audioUrl || existing.audioUrl,
          definitions: candidate.definitions.length ? candidate.definitions : existing.definitions,
          contextSentence: candidate.contextSentence || existing.contextSentence,
          sourcePage: candidate.sourcePage.url || candidate.sourcePage.title
            ? candidate.sourcePage
            : existing.sourcePage,
          updatedAt: now
        };
        await store.put(merged);
        return { ok: true, created: false, note: merged };
      }
      await store.put(candidate);
      return { ok: true, created: true, note: candidate };
    }

    async function enrichDictionary(sourceLang, targetLang, sourceText, payload = {}, now = Date.now()) {
      const existing = await findByContext(sourceLang, targetLang, sourceText);
      if (!existing) return { ok: true, updated: false };
      const defs = sanitizeDefinitions(payload.definitions);
      const next = {
        ...existing,
        phonetic: truncate(payload.phonetic || '', 120) || existing.phonetic,
        audioUrl: typeof payload.audioUrl === 'string' && payload.audioUrl.startsWith('https://')
          ? payload.audioUrl.slice(0, 500)
          : existing.audioUrl,
        definitions: defs.length ? defs : existing.definitions,
        updatedAt: now
      };
      await store.put(next);
      return { ok: true, updated: true, note: next };
    }

    async function updateUserNote(id, userNote, now = Date.now()) {
      const existing = await store.getById(id);
      if (!existing) return { ok: false, code: 'not_found' };
      const next = {
        ...existing,
        userNote: truncate(userNote || '', MAX_NOTE_CHARS),
        updatedAt: now
      };
      await store.put(next);
      return { ok: true, note: next };
    }

    async function removeById(id) {
      const removed = await store.remove(id);
      return { ok: true, removed: removed ? 1 : 0 };
    }

    async function removeMany(ids) {
      const removed = await store.bulkRemove(ids);
      return { ok: true, removed };
    }

    async function removeByContext(sourceLang, targetLang, sourceText) {
      const existing = await findByContext(sourceLang, targetLang, sourceText);
      if (!existing) return { ok: true, removed: 0 };
      await store.remove(existing.id);
      return { ok: true, removed: 1 };
    }

    async function listNotes(filters = {}) {
      const all = await store.getAll();
      const filtered = filterNotes(all, filters);
      const stats = {
        total: all.length,
        unsynced: 0,
        synced: 0,
        failed: 0,
        words: 0,
        sentences: 0
      };
      const domains = new Set();
      for (const note of all) {
        const st = (note.sync && note.sync.status) || 'unsynced';
        if (st === 'synced') stats.synced++;
        else if (st === 'failed') stats.failed++;
        else stats.unsynced++;
        if (note.kind === 'word') stats.words++;
        else stats.sentences++;
        if (note.sourcePage && note.sourcePage.domain) domains.add(note.sourcePage.domain);
      }
      return { ok: true, notes: filtered, stats, domains: Array.from(domains).sort() };
    }

    async function getNotesByIds(ids) {
      const out = [];
      for (const id of (Array.isArray(ids) ? ids : [])) {
        const note = await store.getById(id);
        if (note) out.push(note);
      }
      return out;
    }

    async function importLegacySavedWords(savedWords, now = Date.now()) {
      const list = Array.isArray(savedWords) ? savedWords : [];
      let imported = 0;
      let skipped = 0;
      for (let i = 0; i < list.length; i++) {
        const text = normalizeText(list[i]);
        if (!text) { skipped++; continue; }
        const existing = await findByContext('en', 'zh-CN', text);
        if (existing) { skipped++; continue; }
        const res = await saveNote({
          sourceLang: 'en',
          targetLang: 'zh-CN',
          sourceText: text,
          translatedText: ''
        }, now - (list.length - i));
        if (res.ok && res.created) imported++;
        else skipped++;
      }
      return { ok: true, imported, skipped };
    }

    async function applySyncResults(results, syncedAt = Date.now()) {
      const updated = [];
      for (const entry of (Array.isArray(results) ? results : [])) {
        if (!entry || !entry.etId) continue;
        const note = await store.getById(entry.etId);
        if (!note) continue;
        const status = entry.status === 'created' || entry.status === 'updated' || entry.status === 'duplicate'
          ? 'synced'
          : entry.status === 'skipped'
            ? 'unsynced'
            : 'failed';
        const next = {
          ...note,
          sync: {
            status,
            saydenId: entry.saydenId || (note.sync && note.sync.saydenId) || '',
            lastSyncedAt: status === 'synced' ? syncedAt : ((note.sync && note.sync.lastSyncedAt) || null),
            lastError: status === 'synced' ? '' : truncate(entry.reason || entry.error || '', 200)
          },
          updatedAt: syncedAt
        };
        await store.put(next);
        updated.push(next);
      }
      return updated;
    }

    return {
      findByContext,
      saveNote,
      enrichDictionary,
      updateUserNote,
      removeById,
      removeMany,
      removeByContext,
      listNotes,
      getNotesByIds,
      importLegacySavedWords,
      applySyncResults
    };
  }

  return {
    DB_NAME,
    DB_VERSION,
    NOTES_STORE,
    normalizeText,
    makeDedupeKey,
    classifyKind,
    createNoteRecord,
    filterNotes,
    buildSaydenBatch,
    createMemoryBackend,
    createIndexedDbBackend,
    createNotesService
  };
});
