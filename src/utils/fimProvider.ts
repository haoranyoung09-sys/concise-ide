import type * as Monaco from "monaco-editor";
import { api } from "../services/tauri";
import { useIdeStore } from "../stores/useIdeStore";

const MAX_PREFIX_LINES = 100;
const MAX_SUFFIX_LINES = 40;
const MAX_PREFIX_CHARS = 4000;
const MAX_SUFFIX_CHARS = 1500;
const OFFLINE_COOLDOWN_MS = 4000;

let nextRequestId = 1;
let offlineCooldownUntil = 0;
let lastCache: { key: string; completion: string } | null = null;

export function resetFimOfflineCooldown(): void {
  offlineCooldownUntil = 0;
}

export function extractFimContext(
  model: Monaco.editor.ITextModel,
  position: Monaco.Position,
): { prefix: string; suffix: string } {
  const startLine = Math.max(1, position.lineNumber - MAX_PREFIX_LINES);
  const endLine = Math.min(
    model.getLineCount(),
    position.lineNumber + MAX_SUFFIX_LINES,
  );

  let prefix = model.getValueInRange({
    startLineNumber: startLine,
    startColumn: 1,
    endLineNumber: position.lineNumber,
    endColumn: position.column,
  });

  if (prefix.length > MAX_PREFIX_CHARS) {
    prefix = prefix.slice(prefix.length - MAX_PREFIX_CHARS);
  }

  let suffix = model.getValueInRange({
    startLineNumber: position.lineNumber,
    startColumn: position.column,
    endLineNumber: endLine,
    endColumn: model.getLineMaxColumn(endLine),
  });

  if (suffix.length > MAX_SUFFIX_CHARS) {
    suffix = suffix.slice(0, MAX_SUFFIX_CHARS);
  }

  return { prefix, suffix };
}

function waitWithCancellation(
  ms: number,
  token: Monaco.CancellationToken,
): Promise<boolean> {
  if (ms <= 0) {
    return Promise.resolve(!token.isCancellationRequested);
  }
  return new Promise((resolve) => {
    if (token.isCancellationRequested) {
      resolve(false);
      return;
    }
    let settled = false;
    const cancelDisposable = token.onCancellationRequested(() => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cancelDisposable.dispose();
        resolve(false);
      }
    });
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cancelDisposable.dispose();
        resolve(!token.isCancellationRequested);
      }
    }, ms);
  });
}

export function registerOllamaFimProvider(
  monacoInstance: typeof Monaco,
): Monaco.IDisposable {
  const provider: Monaco.languages.InlineCompletionsProvider = {
    displayName: "Ollama FIM",

    async provideInlineCompletions(model, position, context, token) {
      const store = useIdeStore.getState();
      const { settings } = store;

      if (!settings.fimEnabled || !settings.fimModel.trim()) {
        return { items: [] };
      }

      const isExplicit =
        context.triggerKind ===
        monacoInstance.languages.InlineCompletionTriggerKind.Explicit;

      if (!isExplicit && Date.now() < offlineCooldownUntil) {
        return { items: [] };
      }

      const { prefix, suffix } = extractFimContext(model, position);

      if (!isExplicit && prefix.trim().length === 0 && suffix.trim().length === 0) {
        return { items: [] };
      }

      const language = model.getLanguageId();
      const rawUriPath = model.uri.path || "";
      const fileName = rawUriPath.split(/[\\/]/).pop() || undefined;

      const cacheKey = `${settings.fimModel}\0${fileName ?? ""}\0${language}\0${prefix}\0${suffix}`;
      if (!isExplicit && lastCache && lastCache.key === cacheKey) {
        if (!lastCache.completion) {
          return { items: [] };
        }
        return {
          items: [
            {
              insertText: lastCache.completion,
              range: new monacoInstance.Range(
                position.lineNumber,
                position.column,
                position.lineNumber,
                position.column,
              ),
            },
          ],
        };
      }

      const delay = isExplicit ? 0 : Math.max(80, settings.fimDebounceMs || 280);
      const shouldContinue = await waitWithCancellation(delay, token);
      if (!shouldContinue || token.isCancellationRequested) {
        return { items: [] };
      }

      const requestId = nextRequestId++;
      const cancelDisposable = token.onCancellationRequested(() => {
        void api.ollamaFimCancel(requestId);
      });

      useIdeStore.getState().setFimState("loading", null);

      try {
        const res = await api.ollamaFimComplete({
          baseUrl: settings.ollamaBaseUrl,
          model: settings.fimModel,
          prefix,
          suffix,
          requestId,
          fileName,
          language,
        });

        offlineCooldownUntil = 0;
        useIdeStore.getState().markOllamaConnected(true);

        if (res.cancelled || token.isCancellationRequested) {
          useIdeStore.getState().setFimState("idle", null);
          return { items: [] };
        }

        const completion = res.completion;
        lastCache = { key: cacheKey, completion };
        useIdeStore.getState().setFimState("idle", null);

        if (!completion || completion.trim().length === 0) {
          return { items: [] };
        }

        return {
          items: [
            {
              insertText: completion,
              range: new monacoInstance.Range(
                position.lineNumber,
                position.column,
                position.lineNumber,
                position.column,
              ),
            },
          ],
        };
      } catch (err) {
        const msg = String(err);
        if (msg.includes("无法连接 Ollama")) {
          offlineCooldownUntil = Date.now() + OFFLINE_COOLDOWN_MS;
          useIdeStore.getState().markOllamaConnected(false, msg);
          useIdeStore.getState().setFimState("idle", null);
        } else {
          useIdeStore.getState().setFimState("error", msg);
        }
        return { items: [] };
      } finally {
        cancelDisposable.dispose();
      }
    },

    disposeInlineCompletions() {
      // Nothing to release per completion list.
    },
  };

  return monacoInstance.languages.registerInlineCompletionsProvider("*", provider);
}
