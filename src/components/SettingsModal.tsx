import React, { useEffect, useState } from "react";
import { X, RefreshCw, Sun, Moon } from "lucide-react";
import { useIdeStore } from "../stores/useIdeStore";
import type { AppSettings, IdeThemeId } from "../types/ide";

type SettingsTab = "appearance" | "ai" | "shortcuts";

const SHORTCUTS = [
  { keys: "Ctrl + S", desc: "保存当前文件" },
  { keys: "Ctrl + P", desc: "快速打开文件" },
  { keys: "Ctrl + B", desc: "切换左侧栏" },
  { keys: "Ctrl + Shift + G", desc: "切换 Git 面板" },
  { keys: "Ctrl + L", desc: "切换右侧 AI 栏" },
  { keys: "Ctrl + `", desc: "显示 / 隐藏终端" },
  { keys: "Ctrl + Shift + `", desc: "新建终端" },
  { keys: "Alt + \\", desc: "手动触发 AI 行内补全" },
  { keys: "Ctrl + ,", desc: "打开设置" },
];

export const SettingsModal: React.FC = () => {
  const {
    showSettings,
    setShowSettings,
    settings,
    ollamaHealth,
    ollamaModels,
    updateSettings,
    refreshOllamaStatus,
  } = useIdeStore();

  const [activeTab, setActiveTab] = useState<SettingsTab>("appearance");
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (showSettings) {
      setDraft(settings);
      void handleCheck(settings.ollamaBaseUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSettings]);

  if (!showSettings) return null;

  const handleCheck = async (urlOverride?: string) => {
    setChecking(true);
    await refreshOllamaStatus(urlOverride ?? draft.ollamaBaseUrl);
    setChecking(false);
  };

  const handleSave = async () => {
    await updateSettings(draft);
    await refreshOllamaStatus(draft.ollamaBaseUrl);
    setShowSettings(false);
  };

  const setThemeLive = (theme: IdeThemeId) => {
    setDraft((prev) => ({ ...prev, theme }));
    void updateSettings({ theme });
  };

  const connected = ollamaHealth?.connected ?? false;

  const navBtn = (id: SettingsTab) =>
    `w-full text-left px-3 py-2 rounded-md text-xs transition-colors cursor-pointer ${
      activeTab === id
        ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
    }`;

  return (
    <div
      onClick={() => setShowSettings(false)}
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-xl shadow-2xl overflow-hidden flex flex-col h-[500px] max-h-[86vh]"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between shrink-0">
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            设置
          </span>
          <button
            onClick={() => setShowSettings(false)}
            className="p-1 rounded-md hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <nav className="w-36 shrink-0 border-r border-[var(--border)] bg-[var(--bg-panel)] p-2.5 space-y-1">
            <button
              onClick={() => setActiveTab("appearance")}
              className={navBtn("appearance")}
            >
              外观与编辑
            </button>
            <button onClick={() => setActiveTab("ai")} className={navBtn("ai")}>
              Ollama 模型
            </button>
            <button
              onClick={() => setActiveTab("shortcuts")}
              className={navBtn("shortcuts")}
            >
              快捷键
            </button>
          </nav>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
            {activeTab === "appearance" && (
              <>
                <section className="space-y-2.5">
                  <div className="text-[var(--text-primary)] font-medium">
                    界面主题
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setThemeLive("light")}
                      className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                        draft.theme === "light"
                          ? "border-[var(--text-primary)] bg-[var(--bg-active)]"
                          : "border-[var(--border)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <Sun className="w-4 h-4 text-[var(--text-primary)] shrink-0" />
                      <div>
                        <div className="text-[var(--text-primary)] font-medium">
                          浅色（白）
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          简洁亮白界面
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => setThemeLive("dark")}
                      className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                        draft.theme === "dark"
                          ? "border-[var(--text-primary)] bg-[var(--bg-active)]"
                          : "border-[var(--border)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <Moon className="w-4 h-4 text-[var(--text-primary)] shrink-0" />
                      <div>
                        <div className="text-[var(--text-primary)] font-medium">
                          深色（黑）
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          低对比度哑光黑
                        </div>
                      </div>
                    </button>
                  </div>
                </section>

                <section className="space-y-3 border-t border-[var(--border)] pt-4">
                  <div className="text-[var(--text-primary)] font-medium">
                    编辑器排版
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <label className="flex flex-col gap-1.5 text-[var(--text-secondary)]">
                      <span>字号 (px)</span>
                      <input
                        type="number"
                        min={11}
                        max={24}
                        value={draft.editorFontSize}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            editorFontSize: Number(e.target.value) || 14,
                          })
                        }
                        className="bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)] outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-[var(--text-secondary)]">
                      <span>行高 (px)</span>
                      <input
                        type="number"
                        min={16}
                        max={36}
                        value={draft.editorLineHeight}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            editorLineHeight: Number(e.target.value) || 22,
                          })
                        }
                        className="bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)] outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-[var(--text-secondary)]">
                      <span>Tab 缩进</span>
                      <input
                        type="number"
                        min={2}
                        max={8}
                        step={2}
                        value={draft.editorTabSize}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            editorTabSize: Number(e.target.value) || 4,
                          })
                        }
                        className="bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)] outline-none"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-6 pt-1 text-[var(--text-secondary)]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.editorMinimap}
                        onChange={(e) =>
                          setDraft({ ...draft, editorMinimap: e.target.checked })
                        }
                      />
                      显示右侧缩略图
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.editorWordWrap}
                        onChange={(e) =>
                          setDraft({ ...draft, editorWordWrap: e.target.checked })
                        }
                      />
                      自动折行
                    </label>
                  </div>
                </section>
              </>
            )}

            {activeTab === "ai" && (
              <>
                <section className="space-y-2.5">
                  <div className="text-[var(--text-primary)] font-medium">
                    Ollama 地址
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={draft.ollamaBaseUrl}
                      onChange={(e) =>
                        setDraft({ ...draft, ollamaBaseUrl: e.target.value })
                      }
                      placeholder="http://127.0.0.1:11434"
                      className="flex-1 bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-md px-3 py-1.5 text-[var(--text-primary)] font-mono outline-none"
                    />
                    <button
                      onClick={() => void handleCheck()}
                      disabled={checking}
                      className="px-3 py-1.5 rounded-md bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] border border-[var(--border)] text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`}
                      />
                      <span>检测</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: connected
                          ? "var(--dot-online)"
                          : "var(--dot-offline)",
                      }}
                    />
                    <span>
                      {connected
                        ? `已连接（检测到 ${ollamaModels.length} 个本地模型）`
                        : "未连接到 Ollama"}
                    </span>
                  </div>
                </section>

                <section className="space-y-3 border-t border-[var(--border)] pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="text-[var(--text-primary)] font-medium block">
                        自动填充模型 (FIM)
                      </label>
                      <input
                        list="ollama-models-list"
                        value={draft.fimModel}
                        onChange={(e) =>
                          setDraft({ ...draft, fimModel: e.target.value })
                        }
                        placeholder="在下方本地模型中选择或输入 FIM 模型名"
                        className="w-full bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)] font-mono outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[var(--text-primary)] font-medium block">
                        侧边栏交互模型 (Agent)
                      </label>
                      <input
                        list="ollama-models-list"
                        value={draft.agentModel}
                        onChange={(e) =>
                          setDraft({ ...draft, agentModel: e.target.value })
                        }
                        placeholder="在下方本地模型中选择或输入 Agent 模型名"
                        className="w-full bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-md px-2.5 py-1.5 text-[var(--text-primary)] font-mono outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-[var(--text-secondary)]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.fimEnabled}
                        onChange={(e) =>
                          setDraft({ ...draft, fimEnabled: e.target.checked })
                        }
                      />
                      启用自动填充
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span>补全防抖 (ms)</span>
                      <input
                        type="number"
                        min={100}
                        max={2000}
                        step={50}
                        value={draft.fimDebounceMs}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            fimDebounceMs: Number(e.target.value) || 280,
                          })
                        }
                        className="w-16 bg-[var(--bg-input)] border border-[var(--border-strong)] rounded px-1.5 py-0.5 text-[var(--text-primary)] text-right outline-none"
                      />
                    </label>
                  </div>

                  <datalist id="ollama-models-list">
                    {ollamaModels.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name} ({m.sizeGb} GB)
                      </option>
                    ))}
                  </datalist>

                  {ollamaModels.length > 0 && (
                    <div className="rounded-lg bg-[var(--bg-panel)] border border-[var(--border)] p-2.5 space-y-1.5">
                      <div className="text-[11px] text-[var(--text-muted)]">
                        本地模型（点击快速绑定）：
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ollamaModels.map((m) => (
                          <div
                            key={m.name}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border)] text-[11px]"
                          >
                            <span className="font-mono text-[var(--text-primary)]">
                              {m.name}
                            </span>
                            <button
                              onClick={() => setDraft({ ...draft, fimModel: m.name })}
                              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                            >
                              FIM
                            </button>
                            <button
                              onClick={() =>
                                setDraft({ ...draft, agentModel: m.name })
                              }
                              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                            >
                              Agent
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}

            {activeTab === "shortcuts" && (
              <div className="rounded-lg border border-[var(--border)] overflow-hidden divide-y divide-[var(--border)]">
                {SHORTCUTS.map((item) => (
                  <div
                    key={item.keys}
                    className="px-3.5 py-2.5 flex items-center justify-between"
                  >
                    <span className="text-[var(--text-secondary)]">{item.desc}</span>
                    <kbd className="px-2 py-0.5 rounded bg-[var(--bg-panel)] border border-[var(--border)] font-mono text-[11px] text-[var(--text-primary)]">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--bg-panel)] flex items-center justify-end gap-2 shrink-0">
          <button
            onClick={() => setShowSettings(false)}
            className="px-3.5 py-1.5 rounded-md bg-[var(--bg-hover)] hover:bg-[var(--bg-active)] text-[var(--text-primary)] text-xs cursor-pointer"
          >
            取消
          </button>
          <button
            onClick={() => void handleSave()}
            className="px-4 py-1.5 rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-xs font-medium cursor-pointer"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
};
