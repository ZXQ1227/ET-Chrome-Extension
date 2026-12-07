# Contributing to ET

Thanks for your interest in improving ET! The codebase is intentionally lightweight and modular — plain Manifest V3 JavaScript with zero build step and zero runtime dependencies.

## Project structure

- `manifest.json` — Manifest V3 metadata, minimal permissions (`storage` + two host allowlists), service worker, and content scripts.
- `background.js` — Service worker handling network requests (`translate`, `dictionary`, `pronunciationAudio`) with allowlist validation, `credentials: 'omit'`, timeouts, and single retry on 429/5xx.
- `request-manager.js` — Selection- and language-pair-scoped request context manager preventing stale async responses from overwriting the UI.
- `on-device.js` — Best-effort Chrome 138+ built-in Translator API fallback for supported English-source pairs.
- `pronunciation.js` — Strict accent-specific (`en-GB` / `en-US`) IPA and audio URL resolver.
- `content.js` — Shadow DOM UI (`#et-extension-host`), selection anchoring, caching, pronunciation playback, and translation orchestration.
- `_locales/` — `chrome.i18n` message bundles (`en` and `zh_CN`).
- `tests/` — Automated unit tests using Node.js built-in `node:test`.

## Ways to contribute

- **Bug reports** — open an Issue with the website URL, Chrome version, OS, and steps to reproduce.
- **Site compatibility** — report pages where text selection, the ET icon, or the popup positioning misbehave (e.g. Google Docs, PDF viewers, SPAs).
- **Features** — check the Roadmap in the README first; pick anything marked as open, or propose a new one in an Issue before opening a large PR.
- **Docs & i18n** — improvements to documentation and `_locales/` translations are always welcome.

## Development setup

1. Clone this repository.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the cloned folder.
3. After editing any script or `_locales/` file, click the reload icon on the extension card, then refresh the target page.
4. Run the test suite locally with `npm test` (requires Node.js 18+; no `npm install` needed).

There is no build step or third-party dependency — plain HTML/CSS/JS only.

## Code style

- Keep the extension dependency-free and build-free.
- The in-page UI lives inside a Shadow DOM host (`#et-extension-host`) to avoid clashing with page styles — keep it that way.
- All dynamic HTML insertion must be escaped (`escapeHtml`) to avoid injecting page/translation content as markup.
- Route external network requests through `background.js` with explicit allowlists and `credentials: 'omit'`.
- Keep permissions in `manifest.json` minimal. New host permissions need justification in the PR description.
- Add or update unit tests in `tests/` and make sure `npm test` passes before opening a PR.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep PRs focused: one feature or fix per PR.
3. Describe what you changed and how to test it manually.
4. Make sure `npm test` passes and verify the extension after a reload on a few different sites (article page, SPA, PDF viewer if relevant).

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
