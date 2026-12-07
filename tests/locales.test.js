const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function loadLocale(locale) {
  const filePath = path.join(ROOT, '_locales', locale, 'messages.json');
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

test('en and zh_CN locale bundles define the exact same non-empty message keys', () => {
  const en = loadLocale('en');
  const zh = loadLocale('zh_CN');
  const enKeys = Object.keys(en).sort();
  const zhKeys = Object.keys(zh).sort();

  assert.deepEqual(zhKeys, enKeys);
  for (const key of enKeys) {
    assert.equal(typeof en[key].message, 'string', `en.${key} must have a string message`);
    assert.ok(en[key].message.trim().length > 0, `en.${key} must not be empty`);
    assert.equal(typeof zh[key].message, 'string', `zh_CN.${key} must have a string message`);
    assert.ok(zh[key].message.trim().length > 0, `zh_CN.${key} must not be empty`);
  }
});

test('manifest default_locale matches an existing _locales bundle', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.default_locale, 'en');
  const bundlePath = path.join(ROOT, '_locales', manifest.default_locale, 'messages.json');
  assert.equal(fs.existsSync(bundlePath), true);
});
