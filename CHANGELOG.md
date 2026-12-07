# Changelog

All notable changes to ET will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-12-07

### Added
- **In-page note collection (`☆ / ★`)**: save selected words and sentences directly from the ET translation card into a local IndexedDB notes store (`notes-store.js`), capturing translation, IPA, dictionary definitions, surrounding context sentence, and source webpage metadata (with privacy toggles).
- **ET Notes & Sayden Sync Hub (`popup.html`, `notes.html`)**: lightweight toolbar popup and dedicated notes workspace with instant full-text search, type/language/sync-status filtering, personal memos, British audio playback, legacy `savedWords` one-click read-only import, and batch actions.
- **Multi-select sync to Sayden (`sayden-client.js`)**: connect to local Sayden desktop app (`127.0.0.1:47821` + Pairing Token via on-demand `optional_host_permissions`), push selected notes using the `ET ↔ Sayden Local Bridge v1` (`schemaVersion: 1`) contract with per-item idempotent status tracking, plus `.sayden-et.json` offline export fallback.
- **Bilingual `chrome.i18n` localization (`_locales/en` and `_locales/zh_CN`)**: unified English and Simplified Chinese copy across the card, toolbar popup, and notes workspace.
- **Expanded unit tests**: added `notes-store.test.js`, `sayden-client.test.js`, `locales.test.js`, `pronunciationAudio` validation tests, and extension-page sender isolation tests in `background.test.js`.

### Changed
- Updated `CONTRIBUTING.md` and `CHANGELOG.md` to reflect the current modular Manifest V3 architecture and test suite.

## [0.2.0] - 2026-12-06

### Added
- **Seven-language bidirectional translation**: translate between any two different languages in `{en, zh-CN, ja, ko, fr, de, es}` (42 ordered language pairs), with independent source/target selectors, a one-click swap button, and persisted language-pair preferences in `chrome.storage.local` (defaulting to `en → zh-CN`).
- **Chrome on-device Translator fallback (`on-device.js`)**: falls back to Chrome 138+'s built-in Translator API (bounded to 1.5s) for supported English-source pairs when the network endpoint is rate limited or stalls, with a 60-second cooldown after a 429 and silent model warm-up.
- **Strict accent pronunciation resolver (`pronunciation.js`) & audio proxy**: resolves explicit UK/US dictionary audio assets and fetches verified `-uk.mp3` audio through the service worker with URL, MIME, and size validation.
- **Translated dictionary definitions & inline British pronunciation**: translates English Free Dictionary definitions into the active target language, combines dictionary IPA and translation into a clickable row for British audio, and places an inline British pronunciation button at the end of English source previews.

### Changed
- Scoped dictionary lookups, IPA, and British pronunciation controls strictly to English-source selections so non-English sources never hit the English dictionary endpoint.
- Removed the footer pronunciation controls in favor of inline source-paragraph and clickable IPA playback.
- Promoted `request-manager.js` to track full source/target language pairs while preserving direction-isolated translation cache keys (`<sourceLang>:<targetLang>:<hash>`).

## [0.1.4] - 2026-12-01

### Changed
- Removed the Save control and stopped creating new `savedWords` entries. Existing local `savedWords` data is intentionally preserved.
- Made English the explicit translation source language and removed the misleading language-swap control.
- Added a selection-scoped request manager so stale translation and dictionary responses cannot overwrite the current selection.
- Centralized popup lifecycle transitions for closed/open/pinned states; Escape, outside click, close, and scroll share the close path.
- Translation and dictionary requests now run in a background service worker instead of the page context, with a 4-second per-attempt timeout and one retry on 429/5xx.
- Dismissing the popup no longer cancels a translation that is already in flight. Only a new selection or a language change supersedes it.
- Scrolling now only dismisses the card for page-level scrolls. Inner scroll containers no longer close the popup mid-translation.
- The request timeout starts after the cache lookup instead of before it.
- The translation cache writes a single key per entry and prunes itself in the background.
- Selection support now accepts up to 10,000 characters, with a visible note when the request is truncated to 1,800.

### Added
- Service-worker tests, request-context tests for detached contexts, and CI-compatible `npm test` across both suites.

### Fixed
- The duplicated dictionary-candidate regex in the language-change path used `\\s` and disagreed with the icon path; both now share one pure-word matcher.
- Reply budgets widened to 12s / 6s so a worker cold start or retry cannot produce a false timeout.
- A dismissed card's context no longer diverges from the request manager: the reply is still cached but never painted into a hidden card.

## [0.1.3] - 2026-11-27

### Added
- Translation results are cached in `chrome.storage.local` (last 400 entries, 30-day expiry), so re-selecting the same passage no longer hits the network.
- Failures now explain what happened — rate limited, timed out, unexpected response, or empty result — and offer a **Retry** button instead of making you re-select the text.
- Long selections disclose that only the first 1800 characters are translated.

### Changed
- Translation requests are bounded by an 8-second timeout, so a stalled request can no longer leave the card on "Translating…" indefinitely.
- A newer request always wins: switching the target language cancels the in-flight request, and a late response can no longer overwrite the language you just picked.
- Dropped the unused `dt=bd` parameter from the translation request, which asked Google for dictionary data the extension never read.

## [0.1.2] - 2026-11-27

### Changed
- Selection icon now sits on the same line as the selection, immediately to its right (previously it floated one line above and to the right).
- Multi-line selections anchor the icon to the end of the last visual line via `Range.getClientRects()`, instead of the top-right of the whole block.
- When the right edge has no room, the icon drops just below the end of the selection, right-aligned, instead of tucking above it.

## [0.1.1] - 2026-11-27

### Changed
- Selection icon positioning: the ET icon now prefers appearing to the right of where the selection ends. When there is no room on the right edge of the viewport, it tucks in just above (or below) the end of the selection aligned to its right edge, instead of being clamped onto the screen edge where it overlapped page text.

## [0.1.0] - 2026-11-26

### Added
- Selection-triggered ET action icon with in-page Shadow DOM popup.
- Translation of selected English text into Chinese, Japanese, Korean, French, German, and Spanish via Google's public web translation endpoint.
- Single-word dictionary lookup (IPA + up to 3 definitions) via the Free Dictionary API.
- British (`en-GB`) and American (`en-US`) pronunciation playback using browser SpeechSynthesis.
- Save selected words locally with `chrome.storage.local`.
- Pin / swap-language / close controls on the translation card.

### Known limitations (MVP)
- Translation and dictionary endpoints are public web APIs, not official commercial APIs — availability is best-effort.
- Pronunciation depends on voices installed by the OS/browser; a matching `en-GB`/`en-US` voice may not exist on every device.
- No automated tests yet.

[0.1.0]: https://github.com/ZXQ1227/ET-Chrome-Extension/releases/tag/v0.1.0
