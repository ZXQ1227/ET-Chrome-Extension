const test = require('node:test');
const assert = require('node:assert/strict');
const { createOnDevice } = require('../on-device.js');

function fakeApi(options = {}) {
  const calls = { availability: [], create: [], translate: [] };
  const state = options.availability || 'available';
  const output = options.output === undefined ? '你好' : options.output;
  const api = {
    async availability(request) {
      calls.availability.push(request);
      if (options.availabilityError) throw options.availabilityError;
      return state;
    },
    async create(request) {
      calls.create.push(request);
      if (options.createError) throw options.createError;
      return {
        async translate(text) {
          calls.translate.push(text);
          if (options.translateError) throw options.translateError;
          return typeof output === 'function' ? output(text) : output;
        }
      };
    },
    calls
  };
  return api;
}

test('on-device translates with the built-in model when it is available', async () => {
  const api = fakeApi();
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'zh-CN'), '你好');
  assert.deepEqual(api.calls.availability[0], { sourceLanguage: 'en', targetLanguage: 'zh-Hans' });
  assert.deepEqual(api.calls.create[0], { sourceLanguage: 'en', targetLanguage: 'zh-Hans' });
});

test('on-device reuses one translator instance across calls', async () => {
  const api = fakeApi();
  const translator = createOnDevice(api);
  await translator.translate('one', 'ja');
  await translator.translate('two', 'ja');
  assert.equal(api.calls.create.length, 1);
  assert.deepEqual(api.calls.translate, ['one', 'two']);
});

test('on-device starts a download and falls back when the model is missing', async () => {
  const api = fakeApi({ availability: 'downloadable' });
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
  assert.equal(api.calls.create.length, 1, 'a download should be kicked off for the next selection');
  assert.equal(api.calls.translate.length, 0);
});

test('on-device falls back when the model is unavailable', async () => {
  const api = fakeApi({ availability: 'unavailable' });
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
  assert.equal(api.calls.create.length, 0);
});

test('on-device falls back when availability throws', async () => {
  const api = fakeApi({ availabilityError: new Error('nope') });
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
});

test('on-device falls back when translation throws', async () => {
  const api = fakeApi({ translateError: new Error('model exploded') });
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
});

test('on-device falls back when the result is blank', async () => {
  const api = fakeApi({ output: '   ' });
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
});

test('on-device falls back when creating the translator throws', async () => {
  const api = fakeApi({ createError: new Error('no model') });
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
});

test('on-device gives up after its own timeout', async () => {
  const api = {
    availability: () => new Promise(() => {}),
    create: async () => ({ translate: async () => 'unused' })
  };
  const translator = createOnDevice(api);
  const started = Date.now();
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
  assert.ok(Date.now() - started >= 1400, 'fallback must not wait on a stuck model');
});

test('on-device skips unsupported languages and blank input', async () => {
  const api = fakeApi();
  const translator = createOnDevice(api);
  assert.equal(await translator.translate('hello', 'xx'), null);
  assert.equal(await translator.translate('   ', 'zh-CN'), null);
  assert.equal(api.calls.availability.length, 0);
});

test('on-device skips everything when the browser has no Translator API', async () => {
  const translator = createOnDevice(null);
  assert.equal(await translator.translate('hello', 'zh-CN'), null);
});
