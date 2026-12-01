# Changelog

All notable changes to ET will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

## [Unreleased] - Phase 1

### Changed
- Removed the Save control and stopped creating new `savedWords` entries. Existing local `savedWords` data is intentionally preserved.
- Made English the explicit translation source language and removed the misleading language-swap control.
- Added a selection-scoped request manager so stale translation and dictionary responses cannot overwrite the current selection.
- Invalidated in-flight work when the selection context changes or the popup is dismissed.
- Centralized popup lifecycle transitions for closed/open/pinned states; Escape, outside click, close, and scroll share the close path.

### Added
- Node.js built-in tests for request identity, supersession, target-language changes, and context invalidation.
