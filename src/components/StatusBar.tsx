import React from "react";
import { GitBranch, Loader2 } from "lucide-react";
import { useIdeStore } from "../stores/useIdeStore";

export const StatusBar: React.FC = () => {
  const {
    tabs,
    activeTabPath,
    cursor,
    settings,
    ollamaHealth,
    fimState,
    fimError,
    gitStatus,
    statusMessage,
    setShowSettings,
    focusLeftSidebarView,
  } = useIdeStore();

  const activeTab = tabs.find((t) => t.path === activeTabPath) ?? null;
  const connected = ollamaHealth?.connected ?? false;
  const gitChangesCount = gitStatus?.isRepo
    ? new Set([
        ...gitStatus.staged.map((f) => f.path),
        ...gitStatus.unstaged.map((f) => f.path),
        ...gitStatus.untracked.map((f) => f.path),
      ]).size
    : 0;

  return (
    <footer className="h-6 bg-[var(--bg-bar)] border-t border-[var(--border)] px-3 flex items-center justify-between text-[11px] text-[var(--text-muted)] shrink-0 select-none">
      <div className="flex items-center gap-3 min-w-0">
        {gitStatus?.isRepo && (
          <button
            onClick={() => focusLeftSidebarView("git")}
            title="打开 Git 面板 (Ctrl+Shift+G)"
            className="flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer shrink-0 transition-colors"
          >
            <GitBranch className="w-3 h-3" />
            <span>{gitStatus.branch || "HEAD"}</span>
            {gitChangesCount > 0 && (
              <span className="font-mono text-[10px] opacity-80">
                ({gitChangesCount})
              </span>
            )}
          </button>
        )}

        <button
          onClick={() => setShowSettings(true)}
          className="flex items-center gap-1.5 hover:text-[var(--text-primary)] cursor-pointer shrink-0 transition-colors"
          title="配置 Ollama"
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: connected
                ? "var(--dot-online)"
                : "var(--dot-offline)",
            }}
          />
          <span>Ollama {connected ? "在线" : "离线"}</span>
        </button>

        {fimState === "loading" && (
          <span className="inline-flex items-center gap-1 text-[var(--text-secondary)] shrink-0">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>补全中...</span>
          </span>
        )}

        {fimState === "error" && fimError && (
          <button
            onClick={() => setShowSettings(true)}
            title={fimError}
            className="text-[var(--git-deleted)] truncate max-w-[240px] cursor-pointer hover:underline"
          >
            · {fimError}
          </button>
        )}

        <span className="hidden md:inline truncate">
          {settings.fimModel} / {settings.agentModel}
        </span>

        {statusMessage && (
          <span className="text-[var(--text-secondary)] truncate max-w-[260px]">
            · {statusMessage}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeTab && (
          <>
            <span>
              {cursor.lineNumber}:{cursor.column}
            </span>
            <span className="uppercase">{activeTab.language}</span>
            <span>UTF-8</span>
          </>
        )}
      </div>
    </footer>
  );
};
