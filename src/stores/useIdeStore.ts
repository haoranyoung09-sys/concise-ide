import { create } from "zustand";
import { api } from "../services/tauri";
import type {
  AppSettings,
  CursorPosition,
  EditorTab,
  FileEntry,
  GitCommitInfo,
  GitStatusInfo,
  LeftSidebarView,
  OllamaHealth,
  OllamaModelInfo,
} from "../types/ide";
import { detectLanguage, getFileName } from "../utils/language";
import { resetFimOfflineCooldown } from "../utils/fimProvider";

export const DEFAULT_SETTINGS: AppSettings = {
  ollamaBaseUrl: "http://127.0.0.1:11434",
  fimModel: "",
  agentModel: "",
  fimEnabled: true,
  fimDebounceMs: 280,
  editorFontSize: 14,
  editorTabSize: 4,
  theme: "dark",
  editorMinimap: false,
  editorWordWrap: false,
  editorLineHeight: 22,
  lastWorkspace: null,
};

interface IdeState {
  workspacePath: string | null;
  dirCache: Record<string, FileEntry[]>;
  expandedDirs: Record<string, boolean>;
  tabs: EditorTab[];
  activeTabPath: string | null;
  cursor: CursorPosition;

  showExplorer: boolean;
  leftSidebarView: LeftSidebarView;
  showAiSidebar: boolean;
  showTerminal: boolean;
  terminalOpened: boolean;
  newTerminalSignal: number;
  closeAllTerminalsSignal: number;
  runningTerminalCount: number;
  showQuickOpen: boolean;
  showSettings: boolean;

  settings: AppSettings;
  ollamaHealth: OllamaHealth | null;
  ollamaModels: OllamaModelInfo[];
  fimState: "idle" | "loading" | "error";
  fimError: string | null;

  gitStatus: GitStatusInfo | null;
  gitCommits: GitCommitInfo[];
  gitLoading: boolean;

  statusMessage: string | null;

  initApp: () => Promise<void>;
  openWorkspace: (path?: string) => Promise<void>;
  loadDirectory: (dirPath: string) => Promise<void>;
  toggleDir: (dirPath: string) => Promise<void>;
  refreshDir: (dirPath: string) => Promise<void>;

  openFile: (filePath: string) => Promise<void>;
  reloadOpenFile: (filePath: string) => Promise<void>;
  closeTab: (filePath: string) => void;
  setActiveTab: (filePath: string) => void;
  updateTabContent: (filePath: string, content: string) => void;
  saveFile: (filePath?: string) => Promise<void>;
  setCursor: (cursor: CursorPosition) => void;

  toggleExplorer: () => void;
  openLeftSidebarView: (view: LeftSidebarView) => void;
  focusLeftSidebarView: (view: LeftSidebarView) => void;
  toggleAiSidebar: () => void;
  toggleTerminal: () => void;
  openNewTerminal: () => void;
  closeAllTerminals: () => void;
  setRunningTerminalCount: (count: number) => void;
  setShowQuickOpen: (open: boolean) => void;
  setShowSettings: (open: boolean) => void;

  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  toggleTheme: () => Promise<void>;
  refreshOllamaStatus: (baseUrlOverride?: string) => Promise<void>;
  setFimState: (state: "idle" | "loading" | "error", error?: string | null) => void;
  markOllamaConnected: (connected: boolean, error?: string | null) => void;
  refreshGitStatus: () => Promise<void>;
  setStatusMessage: (msg: string | null) => void;
}

export const useIdeStore = create<IdeState>((set, get) => ({
  workspacePath: null,
  dirCache: {},
  expandedDirs: {},
  tabs: [],
  activeTabPath: null,
  cursor: { lineNumber: 1, column: 1 },

  showExplorer: true,
  leftSidebarView: "explorer",
  showAiSidebar: true,
  showTerminal: false,
  terminalOpened: false,
  newTerminalSignal: 0,
  closeAllTerminalsSignal: 0,
  runningTerminalCount: 0,
  showQuickOpen: false,
  showSettings: false,

  settings: DEFAULT_SETTINGS,
  ollamaHealth: null,
  ollamaModels: [],
  fimState: "idle",
  fimError: null,

  gitStatus: null,
  gitCommits: [],
  gitLoading: false,

  statusMessage: null,

  async initApp() {
    try {
      const loaded = await api.loadSettings();
      const normalizedTheme = loaded.theme === "light" ? "light" : "dark";
      const settings: AppSettings = { ...loaded, theme: normalizedTheme };
      set({ settings });
      void get().refreshOllamaStatus(settings.ollamaBaseUrl);
      if (settings.lastWorkspace) {
        await get().openWorkspace(settings.lastWorkspace);
      }
    } catch {
      set({ settings: DEFAULT_SETTINGS });
    }
  },

  async openWorkspace(explicitPath?: string) {
    try {
      const target = explicitPath ?? (await api.pickFolder());
      if (!target) return;

      const entries = await api.readDirEntries(target);
      set({
        workspacePath: target,
        dirCache: { [target]: entries },
        expandedDirs: { [target]: true },
        statusMessage: `已打开工作区: ${getFileName(target)}`,
      });

      void get().refreshGitStatus();

      const currentSettings = get().settings;
      if (currentSettings.lastWorkspace !== target) {
        await get().updateSettings({ lastWorkspace: target });
      }
    } catch (err) {
      set({ statusMessage: `打开目录失败: ${String(err)}` });
    }
  },

  async loadDirectory(dirPath: string) {
    try {
      const entries = await api.readDirEntries(dirPath);
      set((state) => ({
        dirCache: { ...state.dirCache, [dirPath]: entries },
      }));
    } catch (err) {
      set({ statusMessage: `读取目录失败: ${String(err)}` });
    }
  },

  async toggleDir(dirPath: string) {
    const isExpanded = !!get().expandedDirs[dirPath];
    if (!isExpanded && !get().dirCache[dirPath]) {
      await get().loadDirectory(dirPath);
    }
    set((state) => ({
      expandedDirs: { ...state.expandedDirs, [dirPath]: !isExpanded },
    }));
  },

  async refreshDir(dirPath: string) {
    await get().loadDirectory(dirPath);
    void get().refreshGitStatus();
  },

  async openFile(filePath: string) {
    const existing = get().tabs.find((t) => t.path === filePath);
    if (existing) {
      set({ activeTabPath: filePath });
      return;
    }

    try {
      const content = await api.readTextFile(filePath);
      const newTab: EditorTab = {
        path: filePath,
        name: getFileName(filePath),
        language: detectLanguage(filePath),
        content,
        savedContent: content,
        isDirty: false,
      };
      set((state) => ({
        tabs: [...state.tabs, newTab],
        activeTabPath: filePath,
        statusMessage: null,
      }));
    } catch (err) {
      set({ statusMessage: String(err) });
    }
  },

  async reloadOpenFile(filePath: string) {
    const existing = get().tabs.find((t) => t.path === filePath);
    if (!existing) return;
    try {
      const content = await api.readTextFile(filePath);
      set((state) => ({
        tabs: state.tabs.map((tab) =>
          tab.path === filePath
            ? { ...tab, content, savedContent: content, isDirty: false }
            : tab,
        ),
      }));
    } catch {
      // File may have been deleted during discard
      get().closeTab(filePath);
    }
  },

  closeTab(filePath: string) {
    set((state) => {
      const idx = state.tabs.findIndex((t) => t.path === filePath);
      if (idx === -1) return state;
      const nextTabs = state.tabs.filter((t) => t.path !== filePath);
      let nextActive = state.activeTabPath;
      if (state.activeTabPath === filePath) {
        const fallback = nextTabs[idx] ?? nextTabs[idx - 1] ?? null;
        nextActive = fallback ? fallback.path : null;
      }
      return { tabs: nextTabs, activeTabPath: nextActive };
    });
  },

  setActiveTab(filePath: string) {
    set({ activeTabPath: filePath });
  },

  updateTabContent(filePath: string, content: string) {
    set((state) => ({
      tabs: state.tabs.map((tab) =>
        tab.path === filePath
          ? { ...tab, content, isDirty: content !== tab.savedContent }
          : tab,
      ),
    }));
  },

  async saveFile(filePath?: string) {
    const targetPath = filePath ?? get().activeTabPath;
    if (!targetPath) return;
    const tab = get().tabs.find((t) => t.path === targetPath);
    if (!tab) return;

    try {
      await api.writeTextFile(tab.path, tab.content);
      set((state) => ({
        tabs: state.tabs.map((t) =>
          t.path === targetPath
            ? { ...t, savedContent: t.content, isDirty: false }
            : t,
        ),
        statusMessage: `已保存 ${tab.name}`,
      }));
      void get().refreshGitStatus();
    } catch (err) {
      set({ statusMessage: `保存失败: ${String(err)}` });
    }
  },

  setCursor(cursor: CursorPosition) {
    set({ cursor });
  },

  toggleExplorer() {
    set((s) => ({ showExplorer: !s.showExplorer }));
  },

  openLeftSidebarView(view: LeftSidebarView) {
    set((s) => {
      if (s.showExplorer && s.leftSidebarView === view) {
        return { showExplorer: false };
      }
      return { showExplorer: true, leftSidebarView: view };
    });
    if (view === "git") {
      void get().refreshGitStatus();
    }
  },

  focusLeftSidebarView(view: LeftSidebarView) {
    set({ showExplorer: true, leftSidebarView: view });
    if (view === "git") {
      void get().refreshGitStatus();
    }
  },

  toggleAiSidebar() {
    set((s) => ({ showAiSidebar: !s.showAiSidebar }));
  },

  toggleTerminal() {
    set((s) => {
      const next = !s.showTerminal;
      return {
        showTerminal: next,
        terminalOpened: s.terminalOpened || next,
      };
    });
  },

  openNewTerminal() {
    set((s) => {
      if (!s.terminalOpened) {
        return {
          showTerminal: true,
          terminalOpened: true,
        };
      }
      return {
        showTerminal: true,
        newTerminalSignal: s.newTerminalSignal + 1,
      };
    });
  },

  closeAllTerminals() {
    set((s) => ({
      showTerminal: false,
      closeAllTerminalsSignal: s.closeAllTerminalsSignal + 1,
    }));
  },

  setRunningTerminalCount(count: number) {
    set({ runningTerminalCount: count });
  },

  setShowQuickOpen(open: boolean) {
    set({ showQuickOpen: open });
  },

  setShowSettings(open: boolean) {
    set({ showSettings: open });
  },

  async updateSettings(partial: Partial<AppSettings>) {
    const merged: AppSettings = { ...get().settings, ...partial };
    set({ settings: merged });
    try {
      await api.saveSettings(merged);
    } catch (err) {
      set({ statusMessage: `保存配置失败: ${String(err)}` });
    }
  },

  async toggleTheme() {
    const next = get().settings.theme === "light" ? "dark" : "light";
    await get().updateSettings({ theme: next });
  },

  async refreshOllamaStatus(baseUrlOverride?: string) {
    const url = baseUrlOverride ?? get().settings.ollamaBaseUrl;
    try {
      const health = await api.ollamaCheckHealth(url);
      set({ ollamaHealth: health });
      if (health.connected) {
        resetFimOfflineCooldown();
        const models = await api.ollamaListModels(url);
        set({ ollamaModels: models, fimError: null });
      } else {
        set({ ollamaModels: [] });
      }
    } catch (err) {
      set({
        ollamaHealth: { connected: false, version: null, error: String(err) },
        ollamaModels: [],
      });
    }
  },

  setFimState(fimState, fimError = null) {
    set({ fimState, fimError });
  },

  markOllamaConnected(connected, error = null) {
    const prev = get().ollamaHealth;
    if (prev?.connected === connected && (prev?.error ?? null) === error) {
      return;
    }
    set({
      ollamaHealth: {
        connected,
        version: connected ? prev?.version ?? null : null,
        error,
      },
    });
    if (connected && get().ollamaModels.length === 0) {
      void get().refreshOllamaStatus();
    }
  },

  async refreshGitStatus() {
    const workspace = get().workspacePath;
    if (!workspace) {
      set({ gitStatus: null, gitCommits: [], gitLoading: false });
      return;
    }
    set({ gitLoading: true });
    try {
      const status = await api.gitStatus(workspace);
      if (status.isRepo) {
        const commits = await api.gitLog(workspace, 15).catch(() => []);
        set({ gitStatus: status, gitCommits: commits, gitLoading: false });
      } else {
        set({ gitStatus: status, gitCommits: [], gitLoading: false });
      }
    } catch {
      set({ gitLoading: false });
    }
  },

  setStatusMessage(msg: string | null) {
    set({ statusMessage: msg });
  },
}));
