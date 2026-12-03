import React, { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  FolderGit2,
  GitBranch,
  GitCommitHorizontal,
  History,
  Minus,
  Plus,
  RefreshCw,
  Undo2,
} from "lucide-react";
import { api } from "../services/tauri";
import { useIdeStore } from "../stores/useIdeStore";
import type { GitFileChange } from "../types/ide";
import { getFileName, joinPath } from "../utils/language";
import { FileIcon } from "./FileIcon";

function statusColor(status: string): string {
  switch (status) {
    case "A":
      return "var(--git-added)";
    case "D":
      return "var(--git-deleted)";
    case "U":
      return "var(--git-untracked)";
    default:
      return "var(--git-modified)";
  }
}

function relativeDir(relPath: string): string {
  const normalized = relPath.replace(/\\/g, "/");
  const idx = normalized.lastIndexOf("/");
  return idx > 0 ? normalized.slice(0, idx) : "";
}

export const GitPanel: React.FC = () => {
  const {
    workspacePath,
    gitStatus,
    gitCommits,
    gitLoading,
    openWorkspace,
    openFile,
    reloadOpenFile,
    refreshDir,
    refreshGitStatus,
    setStatusMessage,
  } = useIdeStore();

  const [commitMsg, setCommitMsg] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const runAction = async (
    actionName: string,
    fn: () => Promise<void>,
    successMsg?: string,
  ) => {
    if (!workspacePath || busyAction) return;
    setBusyAction(actionName);
    try {
      await fn();
      await refreshGitStatus();
      if (successMsg) setStatusMessage(successMsg);
    } catch (err) {
      setStatusMessage(`Git ${actionName} 失败: ${String(err)}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleInit = () =>
    runAction(
      "初始化",
      async () => {
        if (!workspacePath) return;
        await api.gitInit(workspacePath);
      },
      "已初始化 Git 仓库",
    );

  const handleStage = (paths: string[] = []) =>
    runAction("暂存", async () => {
      if (!workspacePath) return;
      await api.gitStage(workspacePath, paths);
    });

  const handleUnstage = (paths: string[] = []) =>
    runAction("取消暂存", async () => {
      if (!workspacePath) return;
      await api.gitUnstage(workspacePath, paths);
    });

  const handleDiscard = async (file: GitFileChange, isUntracked: boolean) => {
    if (!workspacePath) return;
    const prompt = isUntracked
      ? `确定要删除未跟踪文件 "${file.path}" 吗？此操作无法撤销。`
      : `确定要放弃 "${file.path}" 的修改吗？`;
    if (!window.confirm(prompt)) return;

    await runAction(
      "放弃更改",
      async () => {
        await api.gitDiscard(workspacePath, file.path, isUntracked);
        const fullPath = joinPath(workspacePath, file.path.replace(/\//g, workspacePath.includes("\\") ? "\\" : "/"));
        await reloadOpenFile(fullPath);
        await refreshDir(workspacePath);
      },
      `已放弃 ${getFileName(file.path)} 的更改`,
    );
  };

  const handleCommit = () => {
    const trimmed = commitMsg.trim();
    if (!trimmed) {
      setStatusMessage("请输入提交信息");
      return;
    }
    void runAction(
      "提交",
      async () => {
        if (!workspacePath) return;
        await api.gitCommit(workspacePath, trimmed);
        setCommitMsg("");
      },
      "已完成 Git 提交",
    );
  };

  const handlePull = () =>
    runAction(
      "拉取",
      async () => {
        if (!workspacePath) return;
        await api.gitPull(workspacePath);
        await refreshDir(workspacePath);
      },
      "已完成 Git 拉取",
    );

  const handlePush = () =>
    runAction(
      "推送",
      async () => {
        if (!workspacePath) return;
        await api.gitPush(workspacePath);
      },
      "已完成 Git 推送",
    );

  const openChangedFile = (relPath: string, status: string) => {
    if (!workspacePath || status === "D") return;
    const sep = workspacePath.includes("\\") ? "\\" : "/";
    const fullPath = joinPath(workspacePath, relPath.replace(/\//g, sep));
    void openFile(fullPath);
  };

  const workingChanges: Array<{ file: GitFileChange; untracked: boolean }> =
    gitStatus?.isRepo
      ? [
          ...gitStatus.unstaged.map((file) => ({ file, untracked: false })),
          ...gitStatus.untracked.map((file) => ({ file, untracked: true })),
        ]
      : [];

  const stagedFiles = gitStatus?.staged ?? [];
  const hasStaged = stagedFiles.length > 0;

  return (
    <div className="h-full bg-[var(--bg-panel)] border-r border-[var(--border)] flex flex-col">
      {/* Header */}
      <div className="h-9 px-3 border-b border-[var(--border)] flex items-center justify-between shrink-0 gap-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitBranch className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
          <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
            {gitStatus?.isRepo && gitStatus.branch ? gitStatus.branch : "Git"}
          </span>
          {gitStatus?.isRepo && (gitStatus.ahead > 0 || gitStatus.behind > 0) && (
            <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
              {gitStatus.ahead > 0 ? `↑${gitStatus.ahead}` : ""}
              {gitStatus.behind > 0 ? `↓${gitStatus.behind}` : ""}
            </span>
          )}
        </div>

        {workspacePath && gitStatus?.isRepo && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              title="拉取 (Git Pull)"
              disabled={!!busyAction}
              onClick={() => void handlePull()}
              className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
            </button>
            <button
              title="推送 (Git Push)"
              disabled={!!busyAction}
              onClick={() => void handlePush()}
              className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
            >
              <ArrowUpFromLine className="w-3.5 h-3.5" />
            </button>
            <button
              title="刷新 Git 状态"
              disabled={gitLoading}
              onClick={() => void refreshGitStatus()}
              className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${gitLoading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {!workspacePath ? (
          <div className="p-4 flex flex-col items-start gap-3 text-xs text-[var(--text-muted)]">
            <p className="leading-relaxed">打开项目目录后可使用 Git 管理。</p>
            <button
              onClick={() => void openWorkspace()}
              className="w-full py-1.5 px-3 rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] font-medium transition-colors cursor-pointer"
            >
              打开文件夹
            </button>
          </div>
        ) : gitStatus && !gitStatus.gitAvailable ? (
          <div className="p-4 text-xs text-[var(--text-muted)] leading-relaxed">
            未检测到系统 Git 命令，请先安装 Git 并将其添加到环境变量 PATH。
          </div>
        ) : gitStatus && !gitStatus.isRepo ? (
          <div className="p-4 flex flex-col items-start gap-3 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              <FolderGit2 className="w-4 h-4 shrink-0" />
              <span>当前目录尚未初始化 Git 仓库</span>
            </div>
            <button
              disabled={!!busyAction}
              onClick={() => void handleInit()}
              className="w-full py-1.5 px-3 rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>初始化 Git 仓库</span>
            </button>
          </div>
        ) : (
          <div className="py-2 space-y-3">
            {/* Commit box */}
            <div className="px-2.5 space-y-1.5">
              <textarea
                rows={2}
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    handleCommit();
                  }
                }}
                placeholder="提交信息（Ctrl+Enter 提交）"
                className="w-full resize-none bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-md px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--text-secondary)]"
              />
              <button
                disabled={!!busyAction || !commitMsg.trim() || !hasStaged}
                onClick={handleCommit}
                title={hasStaged ? "提交已暂存的更改" : "请先暂存至少一个文件"}
                className="w-full py-1.5 px-2.5 rounded-md bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5" />
                <span>提交</span>
              </button>
            </div>

            {/* Staged changes */}
            {stagedFiles.length > 0 && (
              <div>
                <div className="px-3 py-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="font-medium">
                    已暂存的更改 ({stagedFiles.length})
                  </span>
                  <button
                    title="全部取消暂存"
                    onClick={() => void handleUnstage([])}
                    className="p-0.5 rounded hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div>
                  {stagedFiles.map((file) => {
                    const dir = relativeDir(file.path);
                    return (
                      <div
                        key={`staged:${file.path}`}
                        onClick={() => openChangedFile(file.path, file.status)}
                        className="group px-3 py-1 flex items-center justify-between gap-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <FileIcon fileName={file.path} />
                          <span className="truncate">{getFileName(file.path)}</span>
                          {dir && (
                            <span className="text-[10px] text-[var(--text-muted)] truncate">
                              {dir}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            title="取消暂存"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleUnstage([file.path]);
                            }}
                            className="hidden group-hover:flex p-0.5 rounded hover:bg-[var(--bg-active)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className="text-[10px] font-mono font-semibold w-3 text-center"
                            style={{ color: statusColor(file.status) }}
                          >
                            {file.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Working tree changes */}
            <div>
              <div className="px-3 py-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span className="font-medium">
                  更改 ({workingChanges.length})
                </span>
                {workingChanges.length > 0 && (
                  <button
                    title="全部暂存"
                    onClick={() => void handleStage([])}
                    className="p-0.5 rounded hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {workingChanges.length === 0 && stagedFiles.length === 0 ? (
                <div className="px-3 py-2 text-[11px] text-[var(--text-muted)]">
                  工作区干净，暂无未提交的更改。
                </div>
              ) : (
                <div>
                  {workingChanges.map(({ file, untracked }) => {
                    const dir = relativeDir(file.path);
                    return (
                      <div
                        key={`work:${file.path}`}
                        onClick={() => openChangedFile(file.path, file.status)}
                        className="group px-3 py-1 flex items-center justify-between gap-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          <FileIcon fileName={file.path} />
                          <span className="truncate">{getFileName(file.path)}</span>
                          {dir && (
                            <span className="text-[10px] text-[var(--text-muted)] truncate">
                              {dir}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            title="放弃更改"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDiscard(file, untracked);
                            }}
                            className="hidden group-hover:flex p-0.5 rounded hover:bg-[var(--bg-active)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Undo2 className="w-3 h-3" />
                          </button>
                          <button
                            title="暂存更改"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleStage([file.path]);
                            }}
                            className="hidden group-hover:flex p-0.5 rounded hover:bg-[var(--bg-active)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span
                            className="text-[10px] font-mono font-semibold w-3 text-center ml-0.5"
                            style={{ color: statusColor(file.status) }}
                          >
                            {file.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent commits */}
            {gitCommits.length > 0 && (
              <div className="border-t border-[var(--border)] pt-2">
                <div className="px-3 py-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                  <History className="w-3 h-3" />
                  <span>最近提交</span>
                </div>
                <div className="space-y-0.5">
                  {gitCommits.map((commit) => (
                    <div
                      key={commit.hash}
                      title={`${commit.hash} · ${commit.author} · ${commit.relativeTime}\n${commit.message}`}
                      className="px-3 py-1 flex items-start gap-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    >
                      <GitCommitHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[var(--text-primary)]">
                          {commit.message}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)] font-mono">
                          <span>{commit.hash}</span>
                          <span className="font-sans truncate">
                            · {commit.relativeTime}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
