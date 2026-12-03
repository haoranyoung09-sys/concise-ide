import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  RefreshCw,
  Trash2,
  Pencil,
} from "lucide-react";
import { useIdeStore } from "../stores/useIdeStore";
import { api } from "../services/tauri";
import type { FileEntry } from "../types/ide";
import { getFileName, getParentDir, joinPath } from "../utils/language";
import { FileIcon } from "./FileIcon";

interface InlineInputState {
  parentDir: string;
  mode: "file" | "folder" | "rename";
  targetPath?: string;
  initialValue: string;
}

export const FileTree: React.FC = () => {
  const {
    workspacePath,
    dirCache,
    expandedDirs,
    activeTabPath,
    gitStatus,
    openWorkspace,
    toggleDir,
    refreshDir,
    openFile,
    closeTab,
    setStatusMessage,
  } = useIdeStore();

  const gitStatusMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!workspacePath || !gitStatus?.isRepo) return map;
    const normRoot = workspacePath.replace(/\\/g, "/").replace(/\/+$/, "");
    const register = (rel: string, code: string) => {
      const key = `${normRoot}/${rel.replace(/\\/g, "/")}`.toLowerCase();
      if (!map.has(key)) map.set(key, code);
    };
    for (const f of gitStatus.unstaged) register(f.path, f.status);
    for (const f of gitStatus.untracked) register(f.path, "U");
    for (const f of gitStatus.staged) register(f.path, f.status);
    return map;
  }, [workspacePath, gitStatus]);

  const [selectedDir, setSelectedDir] = useState<string | null>(null);
  const [inlineInput, setInlineInput] = useState<InlineInputState | null>(null);
  const [inputValue, setInputValue] = useState("");

  const effectiveTargetDir = selectedDir ?? workspacePath;

  const startCreate = (mode: "file" | "folder") => {
    if (!effectiveTargetDir) return;
    if (!expandedDirs[effectiveTargetDir]) {
      void toggleDir(effectiveTargetDir);
    }
    setInlineInput({
      parentDir: effectiveTargetDir,
      mode,
      initialValue: "",
    });
    setInputValue("");
  };

  const startRename = (entry: FileEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    setInlineInput({
      parentDir: getParentDir(entry.path),
      mode: "rename",
      targetPath: entry.path,
      initialValue: entry.name,
    });
    setInputValue(entry.name);
  };

  const handleDelete = async (entry: FileEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = window.confirm(`确定要删除 "${entry.name}" 吗？`);
    if (!ok) return;
    try {
      await api.deletePath(entry.path);
      closeTab(entry.path);
      await refreshDir(getParentDir(entry.path));
      setStatusMessage(`已删除 ${entry.name}`);
    } catch (err) {
      setStatusMessage(String(err));
    }
  };

  const commitInlineInput = async () => {
    if (!inlineInput) return;
    const trimmed = inputValue.trim();
    const current = inlineInput;
    setInlineInput(null);
    if (!trimmed) return;

    try {
      const target = joinPath(current.parentDir, trimmed);
      if (current.mode === "file") {
        await api.createFile(target);
        await refreshDir(current.parentDir);
        await openFile(target);
      } else if (current.mode === "folder") {
        await api.createDir(target);
        await refreshDir(current.parentDir);
      } else if (current.mode === "rename" && current.targetPath) {
        if (trimmed !== current.initialValue) {
          await api.renamePath(current.targetPath, target);
          await refreshDir(current.parentDir);
        }
      }
    } catch (err) {
      setStatusMessage(String(err));
    }
  };

  const renderNodes = (dirPath: string, depth: number): React.ReactNode => {
    const entries = dirCache[dirPath] ?? [];
    const showCreateInputHere =
      inlineInput &&
      (inlineInput.mode === "file" || inlineInput.mode === "folder") &&
      inlineInput.parentDir === dirPath;

    return (
      <div>
        {showCreateInputHere && (
          <div
            style={{ paddingLeft: `${depth * 14 + 12}px` }}
            className="pr-2 py-1 flex items-center gap-1.5"
          >
            {inlineInput.mode === "folder" ? (
              <Folder className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
            ) : (
              <FileIcon fileName={inputValue || "file.txt"} />
            )}
            <input
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onBlur={() => void commitInlineInput()}
              onKeyDown={(e) => {
                if (e.key === "Enter") void commitInlineInput();
                if (e.key === "Escape") setInlineInput(null);
              }}
              placeholder={inlineInput.mode === "folder" ? "新建文件夹" : "新建文件"}
              className="w-full bg-[var(--bg-input)] border border-[var(--border-strong)] rounded px-1.5 py-0.5 text-xs text-[var(--text-primary)] outline-none"
            />
          </div>
        )}

        {entries.map((entry) => {
          const isExpanded = !!expandedDirs[entry.path];
          const isActive = !entry.isDir && activeTabPath === entry.path;
          const isRenaming =
            inlineInput?.mode === "rename" && inlineInput.targetPath === entry.path;
          const fileGitCode = !entry.isDir
            ? gitStatusMap.get(entry.path.replace(/\\/g, "/").toLowerCase())
            : undefined;

          return (
            <div key={entry.path}>
              <div
                style={{ paddingLeft: `${depth * 14 + 8}px` }}
                onClick={() => {
                  if (entry.isDir) {
                    setSelectedDir(entry.path);
                    void toggleDir(entry.path);
                  } else {
                    setSelectedDir(getParentDir(entry.path));
                    void openFile(entry.path);
                  }
                }}
                className={`group flex items-center justify-between pr-2 py-1 text-xs cursor-pointer transition-colors ${
                  isActive
                    ? "bg-[var(--bg-active)] text-[var(--text-primary)] font-medium"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {entry.isDir ? (
                    <>
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                      )}
                      {isExpanded ? (
                        <FolderOpen className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                      ) : (
                        <Folder className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                      )}
                    </>
                  ) : (
                    <>
                      <span className="w-3.5 shrink-0" />
                      <FileIcon fileName={entry.name} />
                    </>
                  )}

                  {isRenaming ? (
                    <input
                      autoFocus
                      value={inputValue}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setInputValue(e.target.value)}
                      onBlur={() => void commitInlineInput()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void commitInlineInput();
                        if (e.key === "Escape") setInlineInput(null);
                      }}
                      className="w-full bg-[var(--bg-input)] border border-[var(--border-strong)] rounded px-1 py-0.2 text-xs text-[var(--text-primary)] outline-none"
                    />
                  ) : (
                    <span className="truncate">{entry.name}</span>
                  )}
                </div>

                {!isRenaming && (
                  <div className="flex items-center gap-0.5 shrink-0 ml-1">
                    <div className="hidden group-hover:flex items-center gap-0.5">
                      <button
                        title="重命名"
                        onClick={(e) => startRename(entry, e)}
                        className="p-0.5 rounded hover:bg-[var(--bg-active)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        title="删除"
                        onClick={(e) => void handleDelete(entry, e)}
                        className="p-0.5 rounded hover:bg-[var(--bg-active)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {fileGitCode && (
                      <span
                        className="group-hover:hidden text-[10px] font-mono font-semibold w-3 text-center"
                        style={{
                          color:
                            fileGitCode === "A" || fileGitCode === "U"
                              ? "var(--git-added)"
                              : fileGitCode === "D"
                                ? "var(--git-deleted)"
                                : "var(--git-modified)",
                        }}
                      >
                        {fileGitCode}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {entry.isDir && isExpanded && renderNodes(entry.path, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="h-full bg-[var(--bg-panel)] border-r border-[var(--border)] flex flex-col">
      <div className="h-9 px-3 border-b border-[var(--border)] flex items-center justify-between shrink-0">
        <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
          {workspacePath ? getFileName(workspacePath) : "文件"}
        </span>
        {workspacePath && (
          <div className="flex items-center gap-0.5">
            <button
              title="新建文件"
              onClick={() => startCreate("file")}
              className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <FilePlus className="w-3.5 h-3.5" />
            </button>
            <button
              title="新建文件夹"
              onClick={() => startCreate("folder")}
              className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
            <button
              title="刷新"
              onClick={() => void refreshDir(workspacePath)}
              className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {!workspacePath ? (
          <div className="p-4 flex flex-col items-start gap-3 text-xs text-[var(--text-muted)]">
            <p className="leading-relaxed">尚未打开项目目录。</p>
            <button
              onClick={() => void openWorkspace()}
              className="w-full py-1.5 px-3 rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] font-medium transition-colors cursor-pointer"
            >
              打开文件夹
            </button>
          </div>
        ) : (
          renderNodes(workspacePath, 0)
        )}
      </div>
    </div>
  );
};
