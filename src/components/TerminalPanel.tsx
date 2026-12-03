import React, { useEffect, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { listen } from "@tauri-apps/api/event";
import { Plus, Trash2, X } from "lucide-react";
import { api } from "../services/tauri";
import { useIdeStore } from "../stores/useIdeStore";
import type { IdeThemeId } from "../types/ide";

interface TermTab {
  id: string;
  title: string;
}

interface PtyOutputPayload {
  id: string;
  data: string;
}

interface PtyExitPayload {
  id: string;
}

function terminalThemeFor(mode: IdeThemeId) {
  if (mode === "light") {
    return {
      background: "#ffffff",
      foreground: "#18181b",
      cursor: "#18181b",
      selectionBackground: "#18181b22",
    };
  }
  return {
    background: "#121212",
    foreground: "#e4e4e7",
    cursor: "#e4e4e7",
    selectionBackground: "#ffffff26",
  };
}

interface SingleTerminalViewProps {
  ptyId: string;
  visible: boolean;
  themeMode: IdeThemeId;
}

const SingleTerminalView: React.FC<SingleTerminalViewProps> = ({
  ptyId,
  visible,
  themeMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 13,
      fontFamily:
        "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace",
      theme: terminalThemeFor(themeMode),
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(el);
    termRef.current = term;
    fitRef.current = fitAddon;

    const syncResize = () => {
      try {
        fitAddon.fit();
        if (term.cols > 0 && term.rows > 0) {
          void api.ptyResize(ptyId, term.cols, term.rows);
        }
      } catch {
        // ignore hidden fit
      }
    };

    const dataDisposable = term.onData((data) => {
      void api.ptyWrite(ptyId, data);
    });

    let unlistenOut: (() => void) | null = null;
    let unlistenExit: (() => void) | null = null;

    void listen<PtyOutputPayload>("pty-output", (event) => {
      if (event.payload.id === ptyId) {
        term.write(event.payload.data);
      }
    }).then((fn) => {
      unlistenOut = fn;
    });

    void listen<PtyExitPayload>("pty-exit", (event) => {
      if (event.payload.id === ptyId) {
        term.writeln("\r\n[终端会话已结束]");
      }
    }).then((fn) => {
      unlistenExit = fn;
    });

    const resizeObserver = new ResizeObserver(() => {
      syncResize();
    });
    resizeObserver.observe(el);
    requestAnimationFrame(syncResize);

    return () => {
      resizeObserver.disconnect();
      dataDisposable.dispose();
      if (unlistenOut) unlistenOut();
      if (unlistenExit) unlistenExit();
      term.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ptyId]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = terminalThemeFor(themeMode);
    }
  }, [themeMode]);

  useEffect(() => {
    if (visible && fitRef.current && termRef.current) {
      requestAnimationFrame(() => {
        try {
          fitRef.current?.fit();
          const t = termRef.current;
          if (t && t.cols > 0 && t.rows > 0) {
            void api.ptyResize(ptyId, t.cols, t.rows);
          }
          t?.focus();
        } catch {
          // ignore
        }
      });
    }
  }, [visible, ptyId]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full px-2.5 py-1.5 ${visible ? "block" : "hidden"}`}
    />
  );
};

export const TerminalPanel: React.FC = () => {
  const {
    showTerminal,
    newTerminalSignal,
    closeAllTerminalsSignal,
    settings,
    toggleTerminal,
    setRunningTerminalCount,
    setStatusMessage,
  } = useIdeStore();
  const [terms, setTerms] = useState<TermTab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const counterRef = useRef(0);
  const initializedRef = useRef(false);
  const spawningRef = useRef(false);
  const prevShowTerminalRef = useRef(showTerminal);
  const lastNewSignalRef = useRef(newTerminalSignal);
  const lastCloseAllSignalRef = useRef(closeAllTerminalsSignal);

  const createTerminal = async () => {
    spawningRef.current = true;
    try {
      const cwd = useIdeStore.getState().workspacePath;
      const id = await api.ptySpawn(cwd, 100, 24);
      counterRef.current += 1;
      const tab: TermTab = {
        id,
        title: `终端 ${counterRef.current}`,
      };
      setTerms((prev) => [...prev, tab]);
      setActiveId(id);
    } catch (err) {
      setStatusMessage(`启动终端失败: ${String(err)}`);
    } finally {
      spawningRef.current = false;
    }
  };

  const closeTerminal = async (id: string) => {
    try {
      await api.ptyKill(id);
    } catch {
      // ignore
    }
    setTerms((prev) => {
      const next = prev.filter((t) => t.id !== id);
      setActiveId((cur) => (cur === id ? next[next.length - 1]?.id ?? null : cur));
      return next;
    });
  };

  useEffect(() => {
    setRunningTerminalCount(terms.length);
  }, [terms.length, setRunningTerminalCount]);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      void createTerminal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (newTerminalSignal !== lastNewSignalRef.current) {
      lastNewSignalRef.current = newTerminalSignal;
      void createTerminal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newTerminalSignal]);

  useEffect(() => {
    if (closeAllTerminalsSignal !== lastCloseAllSignalRef.current) {
      lastCloseAllSignalRef.current = closeAllTerminalsSignal;
      setTerms((prev) => {
        for (const t of prev) {
          void api.ptyKill(t.id).catch(() => {});
        }
        return [];
      });
      setActiveId(null);
    }
  }, [closeAllTerminalsSignal]);

  useEffect(() => {
    const wasHidden = !prevShowTerminalRef.current;
    prevShowTerminalRef.current = showTerminal;
    if (
      wasHidden &&
      showTerminal &&
      initializedRef.current &&
      terms.length === 0 &&
      !spawningRef.current
    ) {
      void createTerminal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTerminal]);

  return (
    <div className="h-full bg-[var(--bg-editor)] border-t border-[var(--border)] flex flex-col">
      <div className="h-8 px-2.5 bg-[var(--bg-panel)] border-b border-[var(--border)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          <span className="text-[11px] font-medium text-[var(--text-secondary)] mr-2">
            终端
          </span>

          {terms.map((t) => (
            <div
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`group px-2 py-0.5 rounded text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
                t.id === activeId
                  ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{t.title}</span>
              <button
                title="关闭此终端"
                onClick={(e) => {
                  e.stopPropagation();
                  void closeTerminal(t.id);
                }}
                className="opacity-60 hover:opacity-100"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            title="新建终端"
            onClick={() => void createTerminal()}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            title="隐藏终端"
            onClick={toggleTerminal}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative">
        {terms.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)] gap-2">
            <span>没有运行中的终端</span>
            <button
              onClick={() => void createTerminal()}
              className="px-2.5 py-1 rounded bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] cursor-pointer"
            >
              新建终端
            </button>
          </div>
        ) : (
          terms.map((t) => (
            <SingleTerminalView
              key={t.id}
              ptyId={t.id}
              visible={showTerminal && t.id === activeId}
              themeMode={settings.theme}
            />
          ))
        )}
      </div>
    </div>
  );
};
