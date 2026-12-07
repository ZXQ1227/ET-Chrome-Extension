const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'background.js'), 'utf8');
const notesStore = require('../notes-store.js');
const saydenClient = require('../sayden-client.js');

function createMockStorage(initial = {}) {
  const data = { ...initial };
  return {
    async get(keys) {
      if (keys == null) return { ...data };
      if (typeof keys === 'string') return keys in data ? { [keys]: data[keys] } : {};
      const out = {};
      for (const k of keys) if (k in data) out[k] = data[k];
      return out;
    },
    async set(obj) { Object.assign(data, obj); },
    async remove(keys) { for (const k of [].concat(keys)) delete data[k]; },
    _raw: data
  };
}

function loadHandler(fetchImpl, { storageInit } = {}) {
  let handler = null;
  const storage = createMockStorage(storageInit);
  const memoryBackend = notesStore.createMemoryBackend();
  const sandbox = {
    chrome: {
      runtime: {
        id: 'test-ext-id',
        onMessage: { addListener(fn) { handler = fn; } },
        getURL: p => `chrome-extension://test-ext-id/${p}`
      },
      storage: { local: storage },
      tabs: { create: () => Promise.resolve({}) }
    },
    ETNotesStore: {
      ...notesStore,
      createNotesService: () => notesStore.createNotesService(memoryBackend)
    },
    ETSaydenClient: saydenClient,
    fetch: fetchImpl,
    AbortController,
    URL,
    Uint8Array,
    btoa,
    setTimeout,
    clearTimeout,
    encodeURIComponent,
    console
  };
  vm.createContext(sandbox);
  vm.runInContext(SOURCE, sandbox, { filename: 'background.js' });
  assert.equal(typeof handler, 'function', 'worker must register a message handler');
  return handler;
}

function audioResponse(bytes, { status = 200, contentType = 'audio/mpeg' } = {}) {
  const view = Uint8Array.from(bytes);
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get(name) { return name.toLowerCase() === 'content-type' ? contentType : null; } },
    arrayBuffer: () => Promise.resolve(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength))
  };
}

function response(data, status = 200) {
  return { status, ok: status >= 200 && status < 300, json: () => Promise.resolve(data) };
}

function send(handler, message, sender = {}) {
  return new Promise(resolve => {
    const keepChannelOpen = handler(message, sender, value => {
      // The worker runs in a vm realm, so its objects have a different
      // prototype. Normalize before deep-equality assertions.
      resolve(value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
    });
    assert.equal(keepChannelOpen, true, 'handler must keep the message channel open');
  });
}

const GOOGLE_SHAPE = [[['你好', 'hello', null, null, 10]]];
const ENGLISH_SHAPE = [[['hello', '你好', null, null, 10]]];

test('translate returns the text for the default English-to-Chinese pair', async () => {
  const handler = loadHandler(() => Promise.resolve(response(GOOGLE_SHAPE)));
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', sourceLang: 'en', targetLang: 'zh-CN' }), {
    ok: true, text: '你好'
  });
});

test('translate builds a reverse Chinese-to-English request', async () => {
  let requestedUrl = '';
  const handler = loadHandler(url => { requestedUrl = url; return Promise.resolve(response(ENGLISH_SHAPE)); });
  assert.deepEqual(await send(handler, { kind: 'translate', text: '你好', sourceLang: 'zh-CN', targetLang: 'en' }), {
    ok: true, text: 'hello'
  });
  assert.match(requestedUrl, /[?&]sl=zh-CN(?:&|$)/);
  assert.match(requestedUrl, /[?&]tl=en(?:&|$)/);
});

test('all 42 distinct supported language pairs are accepted', async () => {
  const languages = ['en', 'zh-CN', 'ja', 'ko', 'fr', 'de', 'es'];
  for (const sourceLang of languages) {
    for (const targetLang of languages) {
      if (sourceLang === targetLang) continue;
      let requestedUrl = '';
      const handler = loadHandler(url => { requestedUrl = url; return Promise.resolve(response(GOOGLE_SHAPE)); });
      const result = await send(handler, { kind: 'translate', text: 'sample', sourceLang, targetLang });
      assert.equal(result.ok, true, `${sourceLang} -> ${targetLang}`);
      const parsed = new URL(requestedUrl);
      assert.equal(parsed.searchParams.get('sl'), sourceLang);
      assert.equal(parsed.searchParams.get('tl'), targetLang);
    }
  }
});

test('translate rejects identical source and target languages before fetching', async () => {
  let called = false;
  const handler = loadHandler(() => { called = true; return Promise.resolve(response(GOOGLE_SHAPE)); });
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', sourceLang: 'en', targetLang: 'en' }), {
    ok: false, code: 'shape'
  });
  assert.equal(called, false);
});

test('translate rejects an unsupported source language before fetching', async () => {
  let called = false;
  const handler = loadHandler(() => { called = true; return Promise.resolve(response(GOOGLE_SHAPE)); });
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', sourceLang: 'xx', targetLang: 'en' }), {
    ok: false, code: 'shape'
  });
  assert.equal(called, false);
});

test('translate retries once on 429 and returns the successful result', async () => {
  let calls = 0;
  const handler = loadHandler(() => {
    calls++;
    return Promise.resolve(calls === 1 ? response({}, 429) : response(GOOGLE_SHAPE));
  });
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', lang: 'zh-CN' }), {
    ok: true, text: '你好'
  });
  assert.equal(calls, 2);
});

test('translate reports rate limiting after two 429 responses', async () => {
  let calls = 0;
  const handler = loadHandler(() => { calls++; return Promise.resolve(response({}, 429)); });
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', lang: 'zh-CN' }), {
    ok: false, code: 'rate'
  });
  assert.equal(calls, 2);
});

test('translate retries once on 5xx', async () => {
  let calls = 0;
  const handler = loadHandler(() => {
    calls++;
    return Promise.resolve(calls === 1 ? response({}, 500) : response(GOOGLE_SHAPE));
  });
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', lang: 'zh-CN' }), {
    ok: true, text: '你好'
  });
  assert.equal(calls, 2);
});

test('translate rejects an unsupported target language before fetching', async () => {
  let called = false;
  const handler = loadHandler(() => { called = true; return Promise.resolve(response(GOOGLE_SHAPE)); });
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', sourceLang: 'en', targetLang: 'xx' }), {
    ok: false, code: 'shape'
  });
  assert.equal(called, false);
});

test('translate rejects empty input before fetching', async () => {
  let called = false;
  const handler = loadHandler(() => { called = true; return Promise.resolve(response(GOOGLE_SHAPE)); });
  assert.deepEqual(await send(handler, { kind: 'translate', text: '   ', lang: 'zh-CN' }), {
    ok: false, code: 'empty'
  });
  assert.equal(called, false);
});

test('translate maps an aborted fetch to a timeout failure', async () => {
  const handler = loadHandler(() => {
    const error = new Error('aborted');
    error.name = 'AbortError';
    return Promise.reject(error);
  });
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', lang: 'zh-CN' }), {
    ok: false, code: 'timeout'
  });
});

test('translate rejects an unexpected response shape', async () => {
  const handler = loadHandler(() => Promise.resolve(response({ unexpected: true })));
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', lang: 'zh-CN' }), {
    ok: false, code: 'shape'
  });
});

test('translate reports an empty result when no translation text is returned', async () => {
  const handler = loadHandler(() => Promise.resolve(response([[]])));
  assert.deepEqual(await send(handler, { kind: 'translate', text: 'hello', lang: 'zh-CN' }), {
    ok: false, code: 'empty'
  });
});

test('dictionary returns the API payload for a single word', async () => {
  const entry = [{ word: 'hello', phonetics: [], meanings: [] }];
  const handler = loadHandler(() => Promise.resolve(response(entry)));
  assert.deepEqual(await send(handler, { kind: 'dictionary', word: 'hello' }), {
    ok: true, data: entry
  });
});

test('dictionary reports an empty result for a 404', async () => {
  const handler = loadHandler(() => Promise.resolve(response({}, 404)));
  assert.deepEqual(await send(handler, { kind: 'dictionary', word: 'zzzz' }), {
    ok: false, code: 'empty'
  });
});

test('dictionary maps a network failure to a network code', async () => {
  const handler = loadHandler(() => Promise.reject(new Error('offline')));
  assert.deepEqual(await send(handler, { kind: 'dictionary', word: 'hello' }), {
    ok: false, code: 'network'
  });
});

test('pronunciationAudio returns base64 payload for a validated UK dictionary audio URL', async () => {
  const bytes = [73, 68, 51, 3, 0];
  let requestedUrl = '';
  const handler = loadHandler(url => { requestedUrl = url; return Promise.resolve(audioResponse(bytes)); });
  const url = 'https://api.dictionaryapi.dev/media/pronunciations/en/hello-uk.mp3';
  assert.deepEqual(await send(handler, { kind: 'pronunciationAudio', url }), {
    ok: true,
    mimeType: 'audio/mpeg',
    audioBase64: Buffer.from(bytes).toString('base64')
  });
  assert.equal(requestedUrl, url);
});

test('pronunciationAudio rejects non-allowlisted or unlabelled URLs before fetching', async () => {
  let called = false;
  const handler = loadHandler(() => { called = true; return Promise.resolve(audioResponse([1, 2, 3])); });
  const invalidUrls = [
    'http://api.dictionaryapi.dev/media/pronunciations/en/hello-uk.mp3',
    'https://evil.example/media/pronunciations/en/hello-uk.mp3',
    'https://api.dictionaryapi.dev/other/hello-uk.mp3',
    'https://api.dictionaryapi.dev/media/pronunciations/en/hello.mp3',
    'not-a-url'
  ];
  for (const url of invalidUrls) {
    assert.deepEqual(await send(handler, { kind: 'pronunciationAudio', url }), { ok: false, code: 'shape' }, url);
  }
  assert.equal(called, false);
});

test('pronunciationAudio rejects non-audio content types and empty/oversized payloads', async () => {
  const url = 'https://api.dictionaryapi.dev/media/pronunciations/en/hello-us.mp3';
  const htmlHandler = loadHandler(() => Promise.resolve(audioResponse([60, 104, 116, 109, 108], { contentType: 'text/html' })));
  assert.deepEqual(await send(htmlHandler, { kind: 'pronunciationAudio', url }), { ok: false, code: 'shape' });

  const emptyHandler = loadHandler(() => Promise.resolve(audioResponse([])));
  assert.deepEqual(await send(emptyHandler, { kind: 'pronunciationAudio', url }), { ok: false, code: 'shape' });

  const oversizedHandler = loadHandler(() => Promise.resolve({
    status: 200,
    ok: true,
    headers: { get: () => 'audio/mpeg' },
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(2 * 1024 * 1024 + 1))
  }));
  assert.deepEqual(await send(oversizedHandler, { kind: 'pronunciationAudio', url }), { ok: false, code: 'shape' });
});

test('pronunciationAudio maps HTTP errors to network and aborts to timeout', async () => {
  const url = 'https://api.dictionaryapi.dev/media/pronunciations/en/hello-uk.mp3';
  const errorHandler = loadHandler(() => Promise.resolve(audioResponse([], { status: 404 })));
  assert.deepEqual(await send(errorHandler, { kind: 'pronunciationAudio', url }), { ok: false, code: 'network' });

  const timeoutHandler = loadHandler(() => {
    const error = new Error('aborted');
    error.name = 'AbortError';
    return Promise.reject(error);
  });
  assert.deepEqual(await send(timeoutHandler, { kind: 'pronunciationAudio', url }), { ok: false, code: 'timeout' });
});

test('notes lifecycle respects privacy prefs and isolates privileged routes to extension pages', async () => {
  const extSender = { url: 'chrome-extension://test-ext-id/notes.html' };
  const webSender = { url: 'https://untrusted.example/page' };
  const handler = loadHandler((url, opts) => {
    if (url.endsWith('/api/v1/et/import')) {
      const parsed = JSON.parse(opts.body);
      return Promise.resolve(response({
        ok: true,
        batchId: parsed.batchId,
        results: parsed.items.map(it => ({ etId: it.etId, status: 'created', saydenId: 'sd_99' }))
      }));
    }
    return Promise.resolve(response(GOOGLE_SHAPE));
  }, {
    storageInit: {
      'et.saydenConfig': { host: '127.0.0.1', port: 47821, token: 'tok_ok', captureContext: false, captureUrl: false }
    }
  });

  // Untrusted webpage cannot read notes or Sayden config
  assert.deepEqual(await send(handler, { kind: 'noteList' }, webSender), { ok: false, code: 'forbidden' });
  assert.deepEqual(await send(handler, { kind: 'saydenGetConfig' }, webSender), { ok: false, code: 'forbidden' });

  // Saving from content script strips context & URL when disabled in privacy settings
  const saved = await send(handler, {
    kind: 'noteSave',
    sourceLang: 'en',
    targetLang: 'zh-CN',
    sourceText: 'resilient',
    translatedText: '有韧性的',
    contextSentence: 'Secret sentence',
    sourcePage: { title: 'Private Doc', url: 'https://private.example/secret' }
  }, webSender);
  assert.equal(saved.ok, true);
  assert.equal(saved.note.contextSentence, '');
  assert.equal(saved.note.sourcePage.url, '');

  // Check and sync from extension page succeeds and updates sync status
  const checked = await send(handler, { kind: 'noteCheck', sourceLang: 'en', targetLang: 'zh-CN', sourceText: 'resilient' }, webSender);
  assert.equal(checked.saved, true);

  const synced = await send(handler, { kind: 'saydenSync', noteIds: [saved.note.id] }, extSender);
  assert.equal(synced.ok, true);
  assert.equal(synced.synced, 1);

  const listed = await send(handler, { kind: 'noteList', filters: { syncStatus: 'synced' } }, extSender);
  assert.equal(listed.notes.length, 1);
  assert.equal(listed.notes[0].sync.saydenId, 'sd_99');
});

test('unknown message kinds leave the channel closed without a response', () => {
  const handler = loadHandler(() => Promise.resolve(response(GOOGLE_SHAPE)));
  assert.equal(handler({ kind: 'whatever' }, {}, () => {}), undefined);
});
