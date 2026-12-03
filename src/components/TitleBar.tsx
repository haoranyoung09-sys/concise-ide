import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  FolderOpen,
  Moon,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Plus,
  Search,
  Settings,
  Sun,
  Terminal,
  Trash2,
} from "lucide-react";
import { useIdeStore } from "../stores/useIdeStore";
import { getFileName } from "../utils/language";

export const TitleBar: React.FC = () => {
  const {
    workspacePath,
    tabs,
    activeTabPath,
    showExplorer,
    showTerminal,
    showAiSidebar,
    runningTerminalCount,
    settings,
    openWorkspace,
    toggleExplorer,
    toggleTerminal,
    openNewTerminal,
    closeAllTerminals,
    toggleAiSidebar,
    toggleTheme,
    setShowQuickOpen,
    setShowSettings,
  } = useIdeStore();

  const [terminalMenuOpen, setTerminalMenuOpen] = useState(false);
  const terminalMenuRef = useRef<HTMLDivElement | null>(null);

  const activeTab = tabs.find((t) => t.path === activeTabPath) ?? null;
  const isLight = settings.theme === "light";

  useEffect(() => {
    if (!terminalMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        terminalMenuRef.current &&
        !terminalMenuRef.current.contains(e.target as Node)
      ) {
        setTerminalMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTerminalMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [terminalMenuOpen]);

  const iconBtn = (active = false) =>
    `p-1.5 rounded-md transition-colors cursor-pointer ${
      active
        ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
    }`;

  return (
    <header className="h-10 bg-[var(--bg-bar)] border-b border-[var(--border)] px-3 flex items-center justify-between gap-3 shrink-0 select-none relative z-30">
      {/* Left: Workspace switcher & VS Code-style Terminal menu */}
      <div className="flex items-center gap-1 min-w-0">
        <button
          onClick={() => void openWorkspace()}
          title={workspacePath ?? "打开项目文件夹"}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-[var(--bg-hover)] text-xs text-[var(--text-primary)] font-medium transition-colors cursor-pointer max-w-[200px]"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
          <span className="truncate">
            {workspacePath ? getFileName(workspacePath) : "打开文件夹"}
          </span>
        </button>

        <div className="w-px h-3.5 bg-[var(--border)] mx-0.5 shrink-0" />

        <div ref={terminalMenuRef} className="relative shrink-0">
          <button
            onClick={() => setTerminalMenuOpen((v) => !v)}
            title="终端菜单"
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors cursor-pointer ${
              terminalMenuOpen || showTerminal
                ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <Terminal className="w-3.5 h-3.5 shrink-0" />
            <span>终端</span>
            <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
          </button>

          {terminalMenuOpen && (
            <div className="absolute left-0 top-full mt-1 w-52 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-lg z-50 text-xs">
              <button
                onClick={() => {
                  setTerminalMenuOpen(false);
                  openNewTerminal();
                }}
                className="w-full px-3 py-1.5 flex items-center justify-between text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  <span>新建终端</span>
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  Ctrl+Shift+`
                </span>
              </button>

              <button
                onClick={() => {
                  setTerminalMenuOpen(false);
                  toggleTerminal();
                }}
                className="w-full px-3 py-1.5 flex items-center justify-between text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <PanelBottom className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  <span>{showTerminal ? "隐藏终端面板" : "显示终端面板"}</span>
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  Ctrl+`
                </span>
              </button>

              {runningTerminalCount > 0 && (
                <>
                  <div className="my-1 border-t border-[var(--border)]" />
                  <button
                    onClick={() => {
                      setTerminalMenuOpen(false);
                      closeAllTerminals();
                    }}
                    className="w-full px-3 py-1.5 flex items-center justify-between text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>关闭全部终端 ({runningTerminalCount})</span>
                    </span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center: Minimal search bar */}
      <button
        onClick={() => setShowQuickOpen(true)}
        className="flex-1 max-w-sm h-7 px-2.5 rounded-md bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {activeTab ? activeTab.name : "快速打开文件..."}
          </span>
        </div>
        <span className="text-[10px] font-mono opacity-75 shrink-0">Ctrl+P</span>
      </button>

      {/* Right: Layout, Theme & Settings */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          title="侧边栏 (Ctrl+B)"
          onClick={toggleExplorer}
          className={iconBtn(showExplorer)}
        >
          <PanelLeft className="w-4 h-4" />
        </button>
        <button
          title="切换终端面板 (Ctrl+`)"
          onClick={toggleTerminal}
          className={iconBtn(showTerminal)}
        >
          <PanelBottom className="w-4 h-4" />
        </button>
        <button
          title="AI 栏 (Ctrl+L)"
          onClick={toggleAiSidebar}
          className={iconBtn(showAiSidebar)}
        >
          <PanelRight className="w-4 h-4" />
        </button>

        <div className="w-px h-3.5 bg-[var(--border)] mx-1" />

        <button
          title={isLight ? "切换为深色模式" : "切换为浅色模式"}
          onClick={() => void toggleTheme()}
          className={iconBtn(false)}
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <button
          title="设置 (Ctrl+,)"
          onClick={() => setShowSettings(true)}
          className={iconBtn(false)}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
