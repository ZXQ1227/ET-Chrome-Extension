(() => {
  const AUDIO_HOST = 'api.dictionaryapi.dev';
  const AUDIO_PATH = '/media/pronunciations/en/';

  function accentFromAudio(audio) {
    if (typeof audio !== 'string' || !audio.trim()) return null;
    try {
      const url = new URL(audio);
      if (url.protocol !== 'https:' || url.hostname !== AUDIO_HOST ||
          !url.pathname.startsWith(AUDIO_PATH)) return null;
      const match = url.pathname.match(/-(uk|us)\.mp3$/i);
      return match ? match[1].toLowerCase() : null;
    } catch (_) {
      return null;
    }
  }

  function resolve(entry) {
    const result = {
      'en-GB': { ipa: '', audio: '' },
      'en-US': { ipa: '', audio: '' }
    };
    const phonetics = Array.isArray(entry && entry.phonetics) ? entry.phonetics : [];
    for (const phonetic of phonetics) {
      if (!phonetic || typeof phonetic !== 'object') continue;
      const accent = accentFromAudio(phonetic.audio);
      if (!accent) continue;
      const locale = accent === 'uk' ? 'en-GB' : 'en-US';
      if (result[locale].audio) continue;
      result[locale] = {
        ipa: typeof phonetic.text === 'string' ? phonetic.text : '',
        audio: phonetic.audio
      };
    }
    return result;
  }

  const api = { accentFromAudio, resolve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof globalThis !== 'undefined') globalThis.ETPronunciation = api;
})();
