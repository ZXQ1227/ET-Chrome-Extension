# ADR: Bidirectional Translation Language-Pair Architecture

- Status: Accepted
- Date: 2026-12-06
- Related PRD: `docs/product/bidirectional-translation-prd.md`

## Context

The current extension has a fixed English source language. The UI exposes only a target-language selector, the service worker constructs Google Translate requests with `sl=en`, and the Chrome Translator fallback is implemented for English-source pairs. The request context already stores both `sourceLang` and `targetLang`, and the cache key already includes both values.

The approved product scope is any-direction translation among English, Simplified Chinese, Japanese, Korean, French, German, and Spanish.

## Decisions

### 1. Canonical language pair

Use normalized language codes:
`en`, `zh-CN`, `ja`, `ko`, `fr`, `de`, `es`.

Every translation request must carry both `sourceLang` and `targetLang`. The service worker validates both against the same allowlist and rejects equal values.

### 2. Translation provider

Keep the current Google public web endpoint as the network default. Build `sl` and `tl` from the validated pair. Do not add a dependency, API key, host permission, or backend.

The endpoint is unofficial and best-effort; the product documentation must retain that limitation.

### 3. On-device fallback

Keep Chrome Translator API fallback limited to English-source pairs supported by the existing implementation. Do not attempt to claim offline support for all 42 directions. For non-English source pairs, skip local fallback and use the network result/error path.

### 4. Request context

Promote the request manager's language update from target-only to full-pair update. The new context retains the selection identity, changes the context identity, and aborts prior requests. Keep a compatibility wrapper for `updateTargetLang` if useful to avoid unnecessary churn in existing tests/callers.

### 5. Cache compatibility

Cache keys remain `<sourceLang>:<targetLang>:<queryHash>`. The existing English-source key shape is already compatible, so do not migrate or clear cache data. Validate that direction reversal produces a different key.

### 6. User preferences

Persist the selected pair in `chrome.storage.local`, with defaults `en` → `zh-CN`. Treat missing/invalid/equal stored values as invalid configuration and fall back to defaults. Do not change permissions.

### 7. Dictionary and pronunciation

English dictionary lookup and British pronunciation remain source-language-specific. Only run the English dictionary path for an English-source single-word selection. Only show English IPA and British pronunciation controls for English-source text. Continue translating dictionary definitions from English to the selected target language.

## Consequences

- The translation engine and worker become language-pair-aware.
- All 42 directions share the same request, cache, error and UI pipeline.
- The existing English-learning experience remains intact.
- Chrome's local fallback is intentionally asymmetric until broader browser API support is separately verified.
- No new runtime dependency or permission is needed.

## Rejected alternatives

- Automatic language detection: excluded from the approved first release; adds ambiguity and detection failure states.
- Separate translation flows per language: rejected because it duplicates state, caching, and error handling.
- Enabling all-pair on-device fallback by assumption: rejected because the current implementation only maps English-source pairs.
- Replacing the current provider: rejected because it adds scope and operational requirements unrelated to the approved feature.
