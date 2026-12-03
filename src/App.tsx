import React, { useEffect, useState } from "react";
import { TitleBar } from "./components/TitleBar";
import { ActivityBar } from "./components/ActivityBar";
import { FileTree } from "./components/FileTree";
import { GitPanel } from "./components/GitPanel";
import { EditorArea } from "./components/EditorArea";
import { TerminalPanel } from "./components/TerminalPanel";
import { AiSidebarPlaceholder } from "./components/AiSidebarPlaceholder";
import { StatusBar } from "./components/StatusBar";
import { QuickOpenModal } from "./components/QuickOpenModal";
import { SettingsModal } from "./components/SettingsModal";
import { useIdeStore } from "./stores/useIdeStore";

export const App: React.FC = () => {
  const {
    showExplorer,
    leftSidebarView,
    showAiSidebar,
    showTerminal,
    terminalOpened,
    settings,
    initApp,
    saveFile,
    toggleExplorer,
    openLeftSidebarView,
    toggleAiSidebar,
    toggleTerminal,
    openNewTerminal,
    refreshOllamaStatus,
    refreshGitStatus,
    setShowQuickOpen,
    setShowSettings,
  } = useIdeStore();

  const [explorerWidth, setExplorerWidth] = useState(232);
  const [aiWidth, setAiWidth] = useState(296);
  const [terminalHeight, setTerminalHeight] = useState(220);

  useEffect(() => {
    void initApp();
  }, [initApp]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  // Periodically check Ollama & refresh on window focus so starting Ollama
  // after launching the IDE connects automatically.
  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshOllamaStatus();
    }, 10000);

    const onFocus = () => {
      void refreshOllamaStatus();
      void refreshGitStatus();
    };

    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshOllamaStatus, refreshGitStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        void saveFile();
      } else if (key === "p") {
        e.preventDefault();
        setShowQuickOpen(true);
      } else if (key === "b") {
        e.preventDefault();
        toggleExplorer();
      } else if (e.shiftKey && key === "g") {
        e.preventDefault();
        openLeftSidebarView("git");
      } else if (key === "l") {
        e.preventDefault();
        toggleAiSidebar();
      } else if (e.code === "Backquote" || e.key === "`" || e.key === "~") {
        e.preventDefault();
        if (e.shiftKey) {
          openNewTerminal();
        } else {
          toggleTerminal();
        }
      } else if (e.key === ",") {
        e.preventDefault();
        setShowSettings(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    saveFile,
    setShowQuickOpen,
    toggleExplorer,
    openLeftSidebarView,
    toggleAiSidebar,
    toggleTerminal,
    openNewTerminal,
    setShowSettings,
  ]);

  const startHorizontalDrag = (
    e: React.MouseEvent,
    initial: number,
    onMove: (next: number) => void,
    invert = false,
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const handleMouseMove = (ev: MouseEvent) => {
      const delta = invert ? startX - ev.clientX : ev.clientX - startX;
      onMove(initial + delta);
    };
    const handleMouseUp = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const startVerticalDrag = (
    e: React.MouseEvent,
    initial: number,
    onMove: (next: number) => void,
  ) => {
    e.preventDefault();
    const startY = e.clientY;
    const handleMouseMove = (ev: MouseEvent) => {
      const delta = startY - ev.clientY;
      onMove(initial + delta);
    };
    const handleMouseUp = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--bg-editor)] text-[var(--text-primary)]">
      <TitleBar />
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <ActivityBar />

        {showExplorer && (
          <>
            <div style={{ width: explorerWidth }} className="shrink-0 h-full">
              {leftSidebarView === "git" ? <GitPanel /> : <FileTree />}
            </div>
            <div
              onMouseDown={(e) =>
                startHorizontalDrag(e, explorerWidth, (v) =>
                  setExplorerWidth(Math.min(Math.max(v, 180), 460)),
                )
              }
              className="w-1 shrink-0 cursor-col-resize hover:bg-[var(--border-strong)] transition-colors"
            />
          </>
        )}

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0">
            <EditorArea />
          </div>

          {terminalOpened && (
            <>
              <div
                onMouseDown={(e) =>
                  startVerticalDrag(e, terminalHeight, (v) =>
                    setTerminalHeight(Math.min(Math.max(v, 110), 500)),
                  )
                }
                className={
                  showTerminal
                    ? "h-1 shrink-0 cursor-row-resize hover:bg-[var(--border-strong)] transition-colors"
                    : "hidden"
                }
              />
              <div
                style={{ height: terminalHeight }}
                className={showTerminal ? "shrink-0" : "hidden"}
              >
                <TerminalPanel />
              </div>
            </>
          )}
        </div>

        {showAiSidebar && (
          <>
            <div
              onMouseDown={(e) =>
                startHorizontalDrag(
                  e,
                  aiWidth,
                  (v) => setAiWidth(Math.min(Math.max(v, 220), 520)),
                  true,
                )
              }
              className="w-1 shrink-0 cursor-col-resize hover:bg-[var(--border-strong)] transition-colors"
            />
            <div style={{ width: aiWidth }} className="shrink-0 h-full">
              <AiSidebarPlaceholder />
            </div>
          </>
        )}
      </div>

      <StatusBar />
      <QuickOpenModal />
      <SettingsModal />
    </div>
  );
};
