const test = require('node:test');
const assert = require('node:assert/strict');
const { createRequestManager } = require('../request-manager.js');

test('each new selection receives a distinct identity and invalidates prior requests', () => {
  const manager = createRequestManager();
  const first = manager.createSelection('first', 'en', 'zh-CN');
  const firstRequest = manager.begin('translation', first);
  const second = manager.createSelection('second', 'en', 'zh-CN');

  assert.notEqual(first.selectionId, second.selectionId);
  assert.equal(manager.isCurrent(firstRequest), false);
  assert.equal(manager.getCurrent(), second);
});

test('a later request in the same channel supersedes the earlier request', () => {
  const manager = createRequestManager();
  const context = manager.createSelection('hello', 'en', 'zh-CN');
  const first = manager.begin('translation', context);
  const second = manager.begin('translation', context);

  assert.equal(first.controller.signal.aborted, true);
  assert.equal(manager.isCurrent(first), false);
  assert.equal(manager.isCurrent(second), true);
});

test('translation and dictionary requests can be current independently', () => {
  const manager = createRequestManager();
  const context = manager.createSelection('hello', 'en', 'zh-CN');
  const translation = manager.begin('translation', context);
  const dictionary = manager.begin('dictionary', context);

  assert.equal(manager.isCurrent(translation), true);
  assert.equal(manager.isCurrent(dictionary), true);
});

test('changing target language creates a new context and invalidates old work', () => {
  const manager = createRequestManager();
  const zh = manager.createSelection('hello', 'en', 'zh-CN');
  const translation = manager.begin('translation', zh);
  const ja = manager.updateTargetLang('ja');

  assert.equal(ja.selectionId, zh.selectionId);
  assert.notEqual(ja.contextId, zh.contextId);
  assert.equal(ja.targetLang, 'ja');
  assert.equal(translation.controller.signal.aborted, true);
  assert.equal(manager.isCurrent(translation), false);
});

test('invalidated contexts cannot start or complete requests', () => {
  const manager = createRequestManager();
  const context = manager.createSelection('hello', 'en', 'zh-CN');
  const request = manager.begin('translation', context);
  manager.invalidate();

  assert.equal(manager.getCurrent(), null);
  assert.equal(request.controller.signal.aborted, true);
  assert.equal(manager.isCurrent(request), false);
  assert.equal(manager.begin('dictionary', context), null);
});

test('finishing an old request cannot remove a newer request in the same channel', () => {
  const manager = createRequestManager();
  const context = manager.createSelection('hello', 'en', 'zh-CN');
  const oldRequest = manager.begin('translation', context);
  const newRequest = manager.begin('translation', context);
  manager.finish(oldRequest);

  assert.equal(manager.isCurrent(newRequest), true);
});

test('detaching keeps the request alive for caching but hides it from the UI', () => {
  const manager = createRequestManager();
  const context = manager.createSelection('hello', 'en', 'zh-CN');
  const request = manager.begin('translation', context);

  manager.detach();

  assert.equal(manager.getCurrent(), null);
  assert.equal(request.controller.signal.aborted, false);
  assert.equal(manager.isCurrent(request), true, 'reply may still be cached');
  assert.equal(manager.isVisible(request), false, 'reply must not paint a hidden card');
});

test('a new selection after detach supersedes the detached request', () => {
  const manager = createRequestManager();
  const context = manager.createSelection('hello', 'en', 'zh-CN');
  const request = manager.begin('translation', context);
  manager.detach();

  const second = manager.createSelection('world', 'en', 'zh-CN');

  assert.equal(request.controller.signal.aborted, true);
  assert.equal(manager.isCurrent(request), false);
  assert.equal(manager.isVisible(request), false);
  assert.equal(manager.getCurrent(), second);
});

test('invalidate aborts detached work as well', () => {
  const manager = createRequestManager();
  const context = manager.createSelection('hello', 'en', 'zh-CN');
  const request = manager.begin('translation', context);
  manager.detach();
  manager.invalidate();

  assert.equal(request.controller.signal.aborted, true);
  assert.equal(manager.isCurrent(request), false);
  assert.equal(manager.begin('dictionary', context), null);
});


test('changing the full language pair creates a new context and invalidates old work', () => {
  const manager = createRequestManager();
  const initial = manager.createSelection('hello', 'en', 'zh-CN');
  const translation = manager.begin('translation', initial);
  const reversed = manager.updateLanguagePair('zh-CN', 'en');

  assert.equal(reversed.selectionId, initial.selectionId);
  assert.notEqual(reversed.contextId, initial.contextId);
  assert.equal(reversed.sourceLang, 'zh-CN');
  assert.equal(reversed.targetLang, 'en');
  assert.equal(translation.controller.signal.aborted, true);
  assert.equal(manager.isCurrent(translation), false);
});
