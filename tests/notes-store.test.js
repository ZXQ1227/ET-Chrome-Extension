const test = require('node:test');
const assert = require('node:assert/strict');
const storeApi = require('../notes-store.js');

test('saveNote deduplicates by sourceLang, targetLang, and normalized text', async () => {
  const service = storeApi.createNotesService(storeApi.createMemoryBackend());
  const first = await service.saveNote({
    sourceLang: 'en',
    targetLang: 'zh-CN',
    sourceText: '  Resilient  ',
    translatedText: '有韧性的',
    contextSentence: 'A resilient system recovers fast.',
    sourcePage: { title: 'Docs', url: 'https://example.com/docs' }
  }, 1000);
  assert.equal(first.ok, true);
  assert.equal(first.created, true);
  assert.equal(first.note.kind, 'word');
  assert.equal(first.note.sourcePage.domain, 'example.com');

  const second = await service.saveNote({
    sourceLang: 'en',
    targetLang: 'zh-CN',
    sourceText: 'resilient',
    translatedText: '有韧性的；能迅速恢复的',
    phonetic: '/rɪˈzɪl.jənt/'
  }, 2000);
  assert.equal(second.ok, true);
  assert.equal(second.created, false);
  assert.equal(second.note.id, first.note.id);
  assert.equal(second.note.phonetic, '/rɪˈzɪl.jənt/');
  assert.equal(second.note.contextSentence, 'A resilient system recovers fast.');

  const listed = await service.listNotes();
  assert.equal(listed.stats.total, 1);
});

test('classifyKind distinguishes words/short phrases from sentences', () => {
  assert.equal(storeApi.classifyKind('en', 'negotiate'), 'word');
  assert.equal(storeApi.classifyKind('en', 'follow up'), 'word');
  assert.equal(storeApi.classifyKind('en', 'We need to negotiate a quieter room for tonight.'), 'sentence');
  assert.equal(storeApi.classifyKind('zh-CN', '我想把明天的面试改期，请问方便吗？'), 'sentence');
});

test('enrichDictionary updates an existing saved note with IPA, audio, and definitions', async () => {
  const service = storeApi.createNotesService(storeApi.createMemoryBackend());
  await service.saveNote({
    sourceLang: 'en',
    targetLang: 'zh-CN',
    sourceText: 'negotiate',
    translatedText: '协商'
  }, 1000);

  const enriched = await service.enrichDictionary('en', 'zh-CN', 'negotiate', {
    phonetic: '/nɪˈɡəʊ.ʃi.eɪt/',
    audioUrl: 'https://api.dictionaryapi.dev/media/pronunciations/en/negotiate-uk.mp3',
    definitions: [{ pos: 'verb', meaning: '通过讨论达成协议' }]
  }, 1500);
  assert.equal(enriched.ok, true);
  assert.equal(enriched.updated, true);
  assert.equal(enriched.note.phonetic, '/nɪˈɡəʊ.ʃi.eɪt/');
  assert.equal(enriched.note.definitions.length, 1);
});

test('listNotes filters by keyword, kind, language, and sync status', async () => {
  const service = storeApi.createNotesService(storeApi.createMemoryBackend());
  const a = await service.saveNote({
    sourceLang: 'en',
    targetLang: 'zh-CN',
    sourceText: 'negotiate',
    translatedText: '协商',
    userNote: 'hotel check-in'
  }, 1000);
  await service.saveNote({
    sourceLang: 'ja',
    targetLang: 'zh-CN',
    sourceText: 'よろしくお願いします。',
    translatedText: '请多关照。'
  }, 2000);

  await service.applySyncResults([{ etId: a.note.id, status: 'created', saydenId: 'sd_1' }], 3000);

  const byKeyword = await service.listNotes({ q: 'hotel' });
  assert.equal(byKeyword.notes.length, 1);
  assert.equal(byKeyword.notes[0].id, a.note.id);

  const byEnRelated = await service.listNotes({ langFilter: 'en-related' });
  assert.equal(byEnRelated.notes.length, 1);

  const bySynced = await service.listNotes({ syncStatus: 'synced' });
  assert.equal(bySynced.notes.length, 1);
  assert.equal(bySynced.stats.synced, 1);
  assert.equal(bySynced.stats.unsynced, 1);
});

test('importLegacySavedWords imports without duplicating existing items', async () => {
  const service = storeApi.createNotesService(storeApi.createMemoryBackend());
  await service.saveNote({ sourceLang: 'en', targetLang: 'zh-CN', sourceText: 'alpha', translatedText: '阿尔法' });
  const result = await service.importLegacySavedWords(['alpha', 'beta', '  ', 'beta']);
  assert.deepEqual(result, { ok: true, imported: 1, skipped: 3 });
  const listed = await service.listNotes();
  assert.equal(listed.stats.total, 2);
});

test('buildSaydenBatch produces schemaVersion 1 payload matching ET-Sayden contract', async () => {
  const service = storeApi.createNotesService(storeApi.createMemoryBackend());
  const saved = await service.saveNote({
    sourceLang: 'en',
    targetLang: 'zh-CN',
    sourceText: 'deposit',
    translatedText: '押金',
    phonetic: '/dɪˈpɒz.ɪt/',
    contextSentence: 'Is the deposit refundable?',
    sourcePage: { title: 'Hotel Guide', url: 'https://example.com/hotel' }
  }, 5000);

  const batch = storeApi.buildSaydenBatch([saved.note], 'batch_test_1');
  assert.equal(batch.schemaVersion, 1);
  assert.equal(batch.sourceApp, 'et-chrome-extension');
  assert.equal(batch.batchId, 'batch_test_1');
  assert.equal(batch.items.length, 1);
  assert.equal(batch.items[0].etId, saved.note.id);
  assert.equal(batch.items[0].sourceText, 'deposit');
  assert.equal(batch.items[0].sourcePage.url, 'https://example.com/hotel');
  assert.equal(batch.items[0].collectedAt, 5000);
});
