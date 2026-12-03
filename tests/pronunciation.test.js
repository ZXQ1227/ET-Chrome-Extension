const test = require('node:test');
const assert = require('node:assert/strict');
const { accentFromAudio, resolve } = require('../pronunciation.js');

test('recognizes only explicit UK and US dictionary audio assets', () => {
  assert.equal(accentFromAudio('https://api.dictionaryapi.dev/media/pronunciations/en/word-uk.mp3'), 'uk');
  assert.equal(accentFromAudio('https://api.dictionaryapi.dev/media/pronunciations/en/word-us.mp3'), 'us');
  assert.equal(accentFromAudio('https://api.dictionaryapi.dev/media/pronunciations/en/word.mp3'), null);
  assert.equal(accentFromAudio('https://example.com/word-us.mp3'), null);
  assert.equal(accentFromAudio('http://api.dictionaryapi.dev/media/pronunciations/en/word-us.mp3'), null);
});

test('keeps IPA paired with its own accent audio and never copies a generic IPA', () => {
  const result = resolve({
    phonetic: '/generic/',
    phonetics: [
      { text: '/uk-reading/', audio: 'https://api.dictionaryapi.dev/media/pronunciations/en/word-uk.mp3' },
      { text: '/us-reading/', audio: 'https://api.dictionaryapi.dev/media/pronunciations/en/word-us.mp3' }
    ]
  });
  assert.equal(result['en-GB'].ipa, '/uk-reading/');
  assert.equal(result['en-US'].ipa, '/us-reading/');
  assert.match(result['en-GB'].audio, /-uk\.mp3$/);
  assert.match(result['en-US'].audio, /-us\.mp3$/);
});

test('leaves unavailable accent data empty instead of falling back to a shared IPA', () => {
  const result = resolve({
    phonetic: '/generic/',
    phonetics: [{ text: '/uk-only/', audio: 'https://api.dictionaryapi.dev/media/pronunciations/en/word-uk.mp3' }]
  });
  assert.equal(result['en-GB'].ipa, '/uk-only/');
  assert.equal(result['en-US'].ipa, '');
  assert.equal(result['en-US'].audio, '');
});

test('does not infer accent from arbitrary or unlabelled audio', () => {
  const result = resolve({
    phonetics: [
      { text: '/unknown/', audio: 'https://api.dictionaryapi.dev/media/pronunciations/en/word.mp3' },
      { text: '/other/', audio: 'https://example.com/word-us.mp3' }
    ]
  });
  assert.equal(result['en-GB'].audio, '');
  assert.equal(result['en-US'].audio, '');
});
