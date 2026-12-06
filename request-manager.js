(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ETRequestManager = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function createRequestManager() {
    let selectionSequence = 0;
    let contextSequence = 0;
    let requestSequence = 0;
    let currentContext = null;
    // A dismissed card keeps its context here so its in-flight reply can still
    // be cached. It is no longer current for any new UI work.
    let detachedContext = null;
    const active = new Map();

    function abortAll() {
      for (const request of active.values()) request.controller.abort();
      active.clear();
    }

    function createSelection(selectedText, sourceLang, targetLang) {
      abortAll();
      detachedContext = null;
      currentContext = Object.freeze({
        selectionId: ++selectionSequence,
        contextId: ++contextSequence,
        selectedText,
        sourceLang,
        targetLang
      });
      return currentContext;
    }

    function updateLanguagePair(sourceLang, targetLang) {
      if (!currentContext) return null;
      abortAll();
      detachedContext = null;
      currentContext = Object.freeze({
        ...currentContext,
        contextId: ++contextSequence,
        sourceLang,
        targetLang
      });
      return currentContext;
    }

    // Compatibility alias for existing callers while the UI migrates to pairs.
    function updateTargetLang(targetLang) {
      if (!currentContext) return null;
      return updateLanguagePair(currentContext.sourceLang, targetLang);
    }

    function begin(channel, context) {
      const boundContext = context || currentContext;
      if (!boundContext || boundContext !== currentContext) return null;
      const previous = active.get(channel);
      if (previous) previous.controller.abort();
      const request = {
        channel,
        context: boundContext,
        requestId: ++requestSequence,
        controller: new AbortController()
      };
      active.set(channel, request);
      return request;
    }

    // The request is still live and worth caching. This stays true after the
    // card is dismissed, but turns false once a new selection supersedes it.
    function isCurrent(request) {
      return !!request &&
        active.get(request.channel) === request &&
        (currentContext === request.context || detachedContext === request.context);
    }

    // The card that owns the request is still on screen. Only UI writes should
    // be gated on this; network results can be cached regardless.
    function isVisible(request) {
      return !!request &&
        currentContext === request.context &&
        active.get(request.channel) === request;
    }

    function finish(request) {
      if (request && active.get(request.channel) === request) {
        active.delete(request.channel);
      }
    }

    function invalidate() {
      abortAll();
      detachedContext = null;
      currentContext = null;
    }

    // Dismiss the UI without cancelling network work.
    function detach() {
      if (!currentContext) return;
      detachedContext = currentContext;
      currentContext = null;
    }

    return {
      createSelection,
      updateLanguagePair,
      updateTargetLang,
      getCurrent: () => currentContext,
      begin,
      isCurrent,
      isVisible,
      finish,
      invalidate,
      detach
    };
  }

  return { createRequestManager };
});
