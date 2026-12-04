import React, { useEffect, useMemo } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { X, FolderOpen, Search, Settings } from "lucide-react";
import { useIdeStore } from "../stores/useIdeStore";
import { monaco } from "../utils/monacoSetup";
import { registerOllamaFimProvider } from "../utils/fimProvider";
import { FileIcon } from "./FileIcon";

export const EditorArea: React.FC = () => {
  const {
    tabs,
    activeTabPath,
    settings,
    setActiveTab,
    closeTab,
    updateTabContent,
    saveFile,
    setCursor,
    openWorkspace,
    setShowQuickOpen,
    setShowSettings,
  } = useIdeStore();

  const activeTab = tabs.find((t) => t.path === activeTabPath) ?? null;
  const monacoTheme = settings.theme === "light" ? "ide-light" : "ide-dark";

  const editorOptions = useMemo(
    () => ({
      fontSize: settings.editorFontSize,
      lineHeight: settings.editorLineHeight || 22,
      tabSize: settings.editorTabSize,
      fontFamily:
        "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, monospace",
      fontLigatures: true,
      minimap: { enabled: settings.editorMinimap },
      wordWrap: (settings.editorWordWrap ? "on" : "off") as "on" | "off",
      smoothScrolling: true,
      cursorBlinking: "smooth" as const,
      renderWhitespace: "selection" as const,
      automaticLayout: true,
      padding: { top: 12 },
      inlineSuggest: {
        enabled: settings.fimEnabled,
        showToolbar: "onHover" as const,
      },
    }),
    [
      settings.editorFontSize,
      settings.editorLineHeight,
      settings.editorTabSize,
      settings.editorMinimap,
      settings.editorWordWrap,
      settings.fimEnabled,
    ],
  );

  useEffect(() => {
    const disposable = registerOllamaFimProvider(monaco);
    return () => {
      disposable.dispose();
    };
  }, []);

  const handleEditorMount: OnMount = (editor, monacoInstance) => {
    editor.addCommand(
      monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyS,
      () => {
        void useIdeStore.getState().saveFile();
      },
    );

    editor.addCommand(
      monacoInstance.KeyMod.Alt | monacoInstance.KeyCode.Backslash,
      () => {
        editor.trigger("ide", "editor.action.inlineSuggest.trigger", {});
      },
    );

    editor.onDidChangeCursorPosition((e) => {
      setCursor({
        lineNumber: e.position.lineNumber,
        column: e.position.column,
      });
    });
  };

  return (
    <div className="h-full flex flex-col bg-[var(--bg-editor)] min-w-0">
      {/* Tab bar */}
      {tabs.length > 0 && (
        <div className="h-9 bg-[var(--bg-panel)] border-b border-[var(--border)] flex items-center overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const isActive = tab.path === activeTabPath;
            return (
              <div
                key={tab.path}
                onClick={() => setActiveTab(tab.path)}
                onAuxClick={(e) => {
                  if (e.button === 1) closeTab(tab.path);
                }}
                className={`group h-full px-3 flex items-center gap-2 border-r border-[var(--border)] text-xs cursor-pointer shrink-0 transition-colors ${
                  isActive
                    ? "bg-[var(--bg-editor)] text-[var(--text-primary)] font-medium"
                    : "bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <FileIcon fileName={tab.name} />
                <span className="max-w-[160px] truncate">{tab.name}</span>
                {tab.isDirty ? (
                  <button
                    title="未保存"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tab.path);
                    }}
                    className="w-4 h-4 flex items-center justify-center rounded hover:bg-[var(--bg-hover)]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-primary)] group-hover:hidden" />
                    <X className="w-3 h-3 hidden group-hover:block text-[var(--text-secondary)]" />
                  </button>
                ) : (
                  <button
                    title="关闭"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tab.path);
                    }}
                    className="w-4 h-4 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Editor or Minimal Welcome */}
      <div className="flex-1 min-h-0 relative">
        {activeTab ? (
          <Editor
            path={activeTab.path}
            language={activeTab.language}
            value={activeTab.content}
            theme={monacoTheme}
            onChange={(value) => {
              if (value !== undefined) {
                updateTabContent(activeTab.path, value);
              }
            }}
            onMount={handleEditorMount}
            options={editorOptions}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center px-6">
            <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)] mb-1">
              Concise IDE
            </h1>
            <p className="text-xs text-[var(--text-muted)] mb-7">
              Python · C++ · Rust
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
              <button
                onClick={() => void openWorkspace()}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] font-medium transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>打开文件夹</span>
              </button>

              <button
                onClick={() => setShowQuickOpen(true)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] border border-[var(--border)] text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                <span>快速打开</span>
              </button>

              <button
                onClick={() => setShowSettings(true)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] border border-[var(--border)] text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                <span>设置</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {activeTab?.isDirty && (
        <div className="sr-only">
          <button onClick={() => void saveFile(activeTab.path)}>Save</button>
        </div>
      )}
    </div>
  );
};
