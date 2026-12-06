# PRD: Bidirectional Multilingual Translation

- Status: Approved for implementation
- Product: ET - English Translator
- Scope: Seven-language, any-direction translation
- Branch: `feature/bidirectional-translation`
- Baseline: `main` at merge commit `e0ffd35c2c05c85acc41ad81aa3c62ba818129d0`

## 1. Product intent

Evolve ET from an English-source reading translator into a lightweight multilingual selection translator. A user selects text, chooses a source and target language, and receives a translation in the existing in-page card.

Keep ET lightweight: no accounts, backend, AI features, translation history, or new permissions.

## 2. Supported languages

The first release supports these seven language codes in both source and target positions:

| Language | Code |
|---|---|
| English | `en` |
| Chinese (Simplified) | `zh-CN` |
| Japanese | `ja` |
| Korean | `ko` |
| French | `fr` |
| German | `de` |
| Spanish | `es` |

All ordered pairs where source and target differ are supported: 7 × 6 = 42 directions. The UI must reject or prevent identical source and target languages.

Default pair remains English → Chinese.

## 3. User experience

### 3.1 Language controls

Replace the single target-language selector and fixed EN label with:
- Source-language selector.
- Swap button.
- Target-language selector.

The selectors use the same seven-language catalogue. The swap button exchanges both values and immediately retranslates the currently selected text. Changing either selector also retranslates the current selection. The selected text remains unchanged.

### 3.2 Persistence

Persist `sourceLanguage` and `targetLanguage` in `chrome.storage.local`. Defaults are `en` and `zh-CN`. Restore saved values on popup initialization and use them for subsequent selections. Invalid, missing, or identical stored values fall back safely to defaults.

### 3.3 Translation card

Keep the existing source preview, translated result, loading/error/retry behavior, pin/close behavior, and popup placement. Show the selected source language in the source control rather than a hard-coded EN label.

### 3.4 Dictionary and pronunciation compatibility

- The Free Dictionary lookup, English IPA, and British-native word audio remain available only when the selected source language is English and the selection is a single English word.
- English dictionary definitions remain translated from English into the currently selected target language.
- The source-paragraph British pronunciation control remains available only for English-source text.
- For non-English source languages, hide English-only dictionary and British-pronunciation UI. Do not send non-English words to the English dictionary endpoint.
- Do not infer pronunciation for translated output in this release.

## 4. Translation behavior

The content script sends a normalized message:
`{ kind: "translate", text, sourceLang, targetLang }`.

The service worker validates both language codes against the allowlist and rejects identical language pairs before making a request. Google Translate URL parameters use the selected source and target values (`sl` and `tl`).

The public Google Translate endpoint remains the network default. It is not an official API and has no service-level guarantee.

Chrome's built-in Translator API remains a best-effort fallback only for English-source translations supported by the current implementation. It must not be called for unsupported source-language pairs. Other directions use the network path.

## 5. Cache and request correctness

- Cache identity includes source language, target language, and normalized query hash.
- Existing cache entries remain readable and are not bulk-deleted. The current English-source key format is already `en:<target>:<hash>`; preserve compatibility for that format.
- Changing either language creates a new request context and aborts stale translation/dictionary work.
- Responses from an old language pair must never overwrite the current card.
- Keep existing cache size/TTL behavior and legacy `savedWords` data untouched.

## 6. Out of scope

- Automatic source-language detection.
- More than the seven listed languages.
- Side-by-side bilingual reading.
- Translation history, favorites, accounts, sync, or cloud storage.
- AI explanation, rewriting, chat, or voice input.
- New translation providers or new host permissions.
- Pronunciation of non-English source or translated target text.

## 7. Acceptance criteria

1. All 42 ordered language pairs translate through the selected source/target pair.
2. English → Chinese remains the default.
3. Source and target can be changed independently.
4. Swap exchanges the pair and retranslates the current selection without reselecting text.
5. The same text in different directions uses separate cache entries.
6. Changing language pair invalidates stale requests; stale responses never paint the card.
7. Settings persist across popup close/reopen and extension page reload.
8. English-source single-word dictionary lookup, translated definitions, IPA, and British native audio continue to work.
9. Non-English source text never invokes the English dictionary or English-only pronunciation controls.
10. Existing English-source on-device fallback remains available; unsupported local pairs fall through to the network.
11. Existing `savedWords` data is not changed.
12. No new permissions or runtime dependencies are introduced.
13. `npm test` and GitHub Actions pass.

## 8. Delivery plan

- Phase 0: PRD/ADR and branch baseline.
- Phase 1: Language catalogue, dual selectors, swap, settings persistence.
- Phase 2: Dynamic source/target request contract, service-worker validation, cache and request-context isolation.
- Phase 3: Dictionary/pronunciation compatibility by source language.
- Phase 4: Tests, documentation, CI and release review.
