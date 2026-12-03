import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { api } from "../services/tauri";
import { useIdeStore } from "../stores/useIdeStore";
import type { WorkspaceFileItem } from "../types/ide";
import { FileIcon } from "./FileIcon";

export const QuickOpenModal: React.FC = () => {
  const { workspacePath, showQuickOpen, setShowQuickOpen, openFile } =
    useIdeStore();
  const [files, setFiles] = useState<WorkspaceFileItem[]>([]);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!showQuickOpen) return;
    setQuery("");
    setSelectedIndex(0);
    if (!workspacePath) {
      setFiles([]);
      return;
    }
    void api
      .listWorkspaceFiles(workspacePath, 2000)
      .then(setFiles)
      .catch(() => setFiles([]));
  }, [showQuickOpen, workspacePath]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files.slice(0, 60);
    return files
      .filter((f) => f.relativePath.toLowerCase().includes(q))
      .slice(0, 60);
  }, [files, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!showQuickOpen) return null;

  const choose = (item: WorkspaceFileItem) => {
    setShowQuickOpen(false);
    void openFile(item.path);
  };

  return (
    <div
      onClick={() => setShowQuickOpen(false)}
      className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-20 px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-xl shadow-xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-[var(--border)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setShowQuickOpen(false);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIndex((i) =>
                  Math.min(i + 1, Math.max(filtered.length - 1, 0)),
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && filtered[selectedIndex]) {
                choose(filtered[selectedIndex]);
              }
            }}
            placeholder={
              workspacePath ? "搜索文件名或路径..." : "请先打开一个项目目录"
            }
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
        </div>

        <div className="max-h-80 overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
              {workspacePath ? "未找到匹配文件" : "当前未打开工作区"}
            </div>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.path}
                onClick={() => choose(item)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`px-3.5 py-2 flex items-center gap-2.5 text-xs cursor-pointer ${
                  idx === selectedIndex
                    ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <FileIcon fileName={item.name} />
                <span className="font-medium shrink-0 text-[var(--text-primary)]">
                  {item.name}
                </span>
                <span className="text-[var(--text-muted)] truncate font-mono text-[11px]">
                  {item.relativePath}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
