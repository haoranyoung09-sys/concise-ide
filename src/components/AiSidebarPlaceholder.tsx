import React from "react";
import { Settings, RefreshCw } from "lucide-react";
import { useIdeStore } from "../stores/useIdeStore";

export const AiSidebarPlaceholder: React.FC = () => {
  const {
    settings,
    ollamaHealth,
    ollamaModels,
    fimState,
    fimError,
    refreshOllamaStatus,
    setShowSettings,
  } = useIdeStore();

  const connected = ollamaHealth?.connected ?? false;

  return (
    <div className="h-full bg-[var(--bg-panel)] border-l border-[var(--border)] flex flex-col">
      <div className="h-9 px-3 border-b border-[var(--border)] flex items-center justify-between shrink-0">
        <span className="text-[11px] font-medium text-[var(--text-secondary)]">
          AI 助手
        </span>
        <div className="flex items-center gap-0.5">
          <button
            title="刷新 Ollama 状态"
            onClick={() => void refreshOllamaStatus()}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            title="模型设置"
            onClick={() => setShowSettings(true)}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        <div className="space-y-2 pb-3.5 border-b border-[var(--border)]">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Ollama</span>
            <span
              title={ollamaHealth?.error ?? undefined}
              className="inline-flex items-center gap-1.5 text-[var(--text-primary)]"
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: connected
                    ? "var(--dot-online)"
                    : "var(--dot-offline)",
                }}
              />
              {connected ? "在线" : "未连接"}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] font-mono truncate">
            {settings.ollamaBaseUrl}
          </div>
          {connected && (
            <div className="text-[11px] text-[var(--text-muted)]">
              已发现 {ollamaModels.length} 个本地模型
            </div>
          )}
        </div>

        <div className="space-y-3 pb-3.5 border-b border-[var(--border)]">
          <div>
            <div className="text-[11px] text-[var(--text-muted)] mb-0.5">
              自动填充 (FIM)
            </div>
            <div className="font-mono text-[var(--text-primary)] truncate">
              {settings.fimModel || "未配置"}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[var(--text-muted)] mb-0.5">
              侧边栏对话 (Agent)
            </div>
            <div className="font-mono text-[var(--text-primary)] truncate">
              {settings.agentModel || "未配置"}
            </div>
          </div>

          <button
            onClick={() => setShowSettings(true)}
            className="w-full py-1.5 rounded-md bg-[var(--bg-hover)] hover:bg-[var(--bg-active)] text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            配置模型
          </button>
        </div>

        <div className="space-y-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>行内自动补全</span>
            <span>
              {!settings.fimEnabled
                ? "已关闭"
                : fimState === "loading"
                  ? "生成中..."
                  : connected
                    ? "就绪"
                    : "等待 Ollama"}
            </span>
          </div>
          {fimError && (
            <div className="text-[var(--git-deleted)] break-words">
              {fimError}
            </div>
          )}
          <p>
            输入代码后自动触发浅色行内补全，按{" "}
            <kbd className="px-1 py-0.2 rounded bg-[var(--bg-hover)] text-[var(--text-primary)] font-mono">
              Tab
            </kbd>{" "}
            接受，{" "}
            <kbd className="px-1 py-0.2 rounded bg-[var(--bg-hover)] text-[var(--text-primary)] font-mono">
              Alt+\
            </kbd>{" "}
            手动触发。
          </p>
        </div>
      </div>
    </div>
  );
};
