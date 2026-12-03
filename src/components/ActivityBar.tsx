import React from "react";
import { Files, GitBranch } from "lucide-react";
import { useIdeStore } from "../stores/useIdeStore";

export const ActivityBar: React.FC = () => {
  const { showExplorer, leftSidebarView, gitStatus, openLeftSidebarView } =
    useIdeStore();

  const totalGitChanges = gitStatus?.isRepo
    ? new Set([
        ...gitStatus.staged.map((f) => f.path),
        ...gitStatus.unstaged.map((f) => f.path),
        ...gitStatus.untracked.map((f) => f.path),
      ]).size
    : 0;

  const isExplorerActive = showExplorer && leftSidebarView === "explorer";
  const isGitActive = showExplorer && leftSidebarView === "git";

  const itemClass = (active: boolean) =>
    `relative w-10 h-10 flex items-center justify-center transition-colors cursor-pointer ${
      active
        ? "text-[var(--text-primary)] bg-[var(--bg-active)]"
        : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
    }`;

  return (
    <aside className="w-10 shrink-0 h-full bg-[var(--bg-bar)] border-r border-[var(--border)] flex flex-col items-center py-1 gap-0.5 select-none">
      <button
        title="资源管理器 (Ctrl+B)"
        onClick={() => openLeftSidebarView("explorer")}
        className={itemClass(isExplorerActive)}
      >
        {isExplorerActive && (
          <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-[var(--text-primary)] rounded-r" />
        )}
        <Files className="w-[18px] h-[18px]" strokeWidth={1.75} />
      </button>

      <button
        title="源代码管理 / Git (Ctrl+Shift+G)"
        onClick={() => openLeftSidebarView("git")}
        className={itemClass(isGitActive)}
      >
        {isGitActive && (
          <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-[var(--text-primary)] rounded-r" />
        )}
        <GitBranch className="w-[18px] h-[18px]" strokeWidth={1.75} />
        {totalGitChanges > 0 && (
          <span className="absolute right-1 bottom-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] text-[9px] font-semibold leading-[15px] text-center">
            {totalGitChanges > 99 ? "99+" : totalGitChanges}
          </span>
        )}
      </button>
    </aside>
  );
};
