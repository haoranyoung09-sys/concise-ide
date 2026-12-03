export type IdeThemeId = "light" | "dark";

export type LeftSidebarView = "explorer" | "git";

export interface FileEntry {
  name: string;
  path: string;
  isDir: boolean;
  extension: string | null;
}

export interface WorkspaceFileItem {
  name: string;
  path: string;
  relativePath: string;
}

export interface EditorTab {
  path: string;
  name: string;
  language: string;
  content: string;
  savedContent: string;
  isDirty: boolean;
}

export interface AppSettings {
  ollamaBaseUrl: string;
  fimModel: string;
  agentModel: string;
  fimEnabled: boolean;
  fimDebounceMs: number;
  editorFontSize: number;
  editorTabSize: number;
  theme: IdeThemeId;
  editorMinimap: boolean;
  editorWordWrap: boolean;
  editorLineHeight: number;
  lastWorkspace: string | null;
}

export interface OllamaModelInfo {
  name: string;
  sizeGb: number;
  family: string | null;
  parameterSize: string | null;
  quantization: string | null;
}

export interface OllamaHealth {
  connected: boolean;
  version: string | null;
  error: string | null;
}

export interface CursorPosition {
  lineNumber: number;
  column: number;
}

export interface OllamaFimResponse {
  completion: string;
  modelUsed: string;
  cancelled: boolean;
}

export interface GitFileChange {
  path: string;
  status: string;
  staged: boolean;
}

export interface GitCommitInfo {
  hash: string;
  message: string;
  author: string;
  relativeTime: string;
}

export interface GitStatusInfo {
  isRepo: boolean;
  gitAvailable: boolean;
  branch: string;
  ahead: number;
  behind: number;
  staged: GitFileChange[];
  unstaged: GitFileChange[];
  untracked: GitFileChange[];
}
