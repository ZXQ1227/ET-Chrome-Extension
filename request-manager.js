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
    const active = new Map();

    function abortAll() {
      for (const request of active.values()) request.controller.abort();
      active.clear();
    }

    function createSelection(selectedText, sourceLang, targetLang) {
      abortAll();
      currentContext = Object.freeze({
        selectionId: ++selectionSequence,
        contextId: ++contextSequence,
        selectedText,
        sourceLang,
        targetLang
      });
      return currentContext;
    }

    function updateTargetLang(targetLang) {
      if (!currentContext) return null;
      abortAll();
      currentContext = Object.freeze({
        ...currentContext,
        contextId: ++contextSequence,
        targetLang
      });
      return currentContext;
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

    function isCurrent(request) {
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
      currentContext = null;
    }

    return {
      createSelection,
      updateTargetLang,
      getCurrent: () => currentContext,
      begin,
      isCurrent,
      finish,
      invalidate
    };
  }

  return { createRequestManager };
});
