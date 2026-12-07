const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'background.js'), 'utf8');

function loadHandler(fetchImpl) {
  let handler = null;
  const sandbox = {
    chrome: { runtime: { onMessage: { addListener(fn) { handler = fn; } } } },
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

function send(handler, message) {
  return new Promise(resolve => {
    const keepChannelOpen = handler(message, {}, value => {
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

test('unknown message kinds leave the channel closed without a response', () => {
  const handler = loadHandler(() => Promise.resolve(response(GOOGLE_SHAPE)));
  assert.equal(handler({ kind: 'whatever' }, {}, () => {}), undefined);
});
