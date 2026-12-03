import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import type {
  AppSettings,
  FileEntry,
  GitCommitInfo,
  GitStatusInfo,
  OllamaFimResponse,
  OllamaHealth,
  OllamaModelInfo,
  WorkspaceFileItem,
} from "../types/ide";

export const api = {
  async pickFolder(): Promise<string | null> {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "打开项目文件夹",
    });
    return typeof selected === "string" ? selected : null;
  },

  readDirEntries(path: string): Promise<FileEntry[]> {
    return invoke<FileEntry[]>("read_dir_entries", { path });
  },

  readTextFile(path: string): Promise<string> {
    return invoke<string>("read_text_file", { path });
  },

  writeTextFile(path: string, content: string): Promise<void> {
    return invoke<void>("write_text_file", { path, content });
  },

  createFile(path: string): Promise<void> {
    return invoke<void>("create_file", { path });
  },

  createDir(path: string): Promise<void> {
    return invoke<void>("create_dir", { path });
  },

  renamePath(oldPath: string, newPath: string): Promise<void> {
    return invoke<void>("rename_path", { oldPath, newPath });
  },

  deletePath(path: string): Promise<void> {
    return invoke<void>("delete_path", { path });
  },

  listWorkspaceFiles(root: string, limit = 2000): Promise<WorkspaceFileItem[]> {
    return invoke<WorkspaceFileItem[]>("list_workspace_files", { root, limit });
  },

  ptySpawn(cwd?: string | null, cols = 80, rows = 24): Promise<string> {
    return invoke<string>("pty_spawn", { cwd: cwd ?? null, cols, rows });
  },

  ptyWrite(id: string, data: string): Promise<void> {
    return invoke<void>("pty_write", { id, data });
  },

  ptyResize(id: string, cols: number, rows: number): Promise<void> {
    return invoke<void>("pty_resize", { id, cols, rows });
  },

  ptyKill(id: string): Promise<void> {
    return invoke<void>("pty_kill", { id });
  },

  loadSettings(): Promise<AppSettings> {
    return invoke<AppSettings>("load_settings");
  },

  saveSettings(settings: AppSettings): Promise<void> {
    return invoke<void>("save_settings", { settings });
  },

  ollamaCheckHealth(baseUrl: string): Promise<OllamaHealth> {
    return invoke<OllamaHealth>("ollama_check_health", { baseUrl });
  },

  ollamaListModels(baseUrl: string): Promise<OllamaModelInfo[]> {
    return invoke<OllamaModelInfo[]>("ollama_list_models", { baseUrl });
  },

  ollamaFimComplete(params: {
    baseUrl: string;
    model: string;
    prefix: string;
    suffix: string;
    requestId: number;
    fileName?: string;
    language?: string;
  }): Promise<OllamaFimResponse> {
    return invoke<OllamaFimResponse>("ollama_fim_complete", params);
  },

  ollamaFimCancel(requestId: number): Promise<void> {
    return invoke<void>("ollama_fim_cancel", { requestId });
  },

  gitStatus(repoPath: string): Promise<GitStatusInfo> {
    return invoke<GitStatusInfo>("git_status", { repoPath });
  },

  gitInit(repoPath: string): Promise<void> {
    return invoke<void>("git_init", { repoPath });
  },

  gitStage(repoPath: string, paths: string[] = []): Promise<void> {
    return invoke<void>("git_stage", { repoPath, paths });
  },

  gitUnstage(repoPath: string, paths: string[] = []): Promise<void> {
    return invoke<void>("git_unstage", { repoPath, paths });
  },

  gitDiscard(
    repoPath: string,
    path: string,
    isUntracked: boolean,
  ): Promise<void> {
    return invoke<void>("git_discard", { repoPath, path, isUntracked });
  },

  gitCommit(repoPath: string, message: string): Promise<string> {
    return invoke<string>("git_commit", { repoPath, message });
  },

  gitLog(repoPath: string, limit = 15): Promise<GitCommitInfo[]> {
    return invoke<GitCommitInfo[]>("git_log", { repoPath, limit });
  },

  gitPull(repoPath: string): Promise<string> {
    return invoke<string>("git_pull", { repoPath });
  },

  gitPush(repoPath: string): Promise<string> {
    return invoke<string>("git_push", { repoPath });
  },
};
