import React from "react";
import {
  Braces,
  Code2,
  Database,
  File,
  FileCode,
  FileImage,
  FileLock2,
  FileSpreadsheet,
  FileTerminal,
  FileText,
  GitBranch,
  Hash,
  Settings2,
} from "lucide-react";

export type FileIconKind =
  | "python"
  | "rust"
  | "cpp"
  | "c"
  | "header"
  | "typescript"
  | "javascript"
  | "json"
  | "html"
  | "css"
  | "markdown"
  | "shell"
  | "config"
  | "git"
  | "sql"
  | "image"
  | "go"
  | "java"
  | "lock"
  | "data"
  | "text"
  | "default";

export function getFileIconKind(fileName: string): FileIconKind {
  const normalized = fileName.replace(/\\/g, "/");
  const base = (normalized.split("/").pop() ?? "").toLowerCase();

  if (
    base === ".gitignore" ||
    base === ".gitattributes" ||
    base === ".gitmodules" ||
    base === ".gitconfig"
  ) {
    return "git";
  }
  if (
    base === "makefile" ||
    base === "dockerfile" ||
    base.startsWith("dockerfile.")
  ) {
    return "shell";
  }
  if (
    base === "cmakelists.txt" ||
    base === "cargo.toml" ||
    base === "package.json" ||
    base === "tsconfig.json" ||
    base === "vite.config.ts" ||
    base === "vite.config.js" ||
    base.startsWith(".env")
  ) {
    return base.endsWith(".json") ? "json" : "config";
  }
  if (base === "cargo.lock" || base === "package-lock.json" || base === "yarn.lock" || base === "pnpm-lock.yaml") {
    return "lock";
  }

  const ext = base.includes(".") ? base.split(".").pop() ?? "" : "";

  switch (ext) {
    case "py":
    case "pyi":
    case "pyw":
    case "ipynb":
      return "python";
    case "rs":
      return "rust";
    case "cpp":
    case "cc":
    case "cxx":
    case "c++":
    case "inl":
      return "cpp";
    case "c":
      return "c";
    case "h":
    case "hh":
    case "hpp":
    case "hxx":
      return "header";
    case "ts":
    case "tsx":
    case "mts":
    case "cts":
      return "typescript";
    case "js":
    case "jsx":
    case "mjs":
    case "cjs":
      return "javascript";
    case "json":
    case "jsonc":
    case "json5":
      return "json";
    case "html":
    case "htm":
    case "xml":
    case "vue":
    case "svelte":
      return "html";
    case "css":
    case "scss":
    case "sass":
    case "less":
      return "css";
    case "md":
    case "markdown":
    case "mdx":
      return "markdown";
    case "sh":
    case "bash":
    case "zsh":
    case "fish":
    case "ps1":
    case "bat":
    case "cmd":
      return "shell";
    case "toml":
    case "yaml":
    case "yml":
    case "ini":
    case "cfg":
    case "conf":
    case "cmake":
    case "properties":
      return "config";
    case "sql":
    case "db":
    case "sqlite":
      return "sql";
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "webp":
    case "svg":
    case "ico":
    case "bmp":
      return "image";
    case "go":
      return "go";
    case "java":
    case "kt":
    case "kts":
    case "scala":
      return "java";
    case "lock":
      return "lock";
    case "csv":
    case "tsv":
    case "xlsx":
      return "data";
    case "txt":
    case "log":
      return "text";
    default:
      return "default";
  }
}

interface BadgeSvgProps {
  label: string;
  color: string;
  className?: string;
}

const CompactBadgeIcon: React.FC<BadgeSvgProps> = ({
  label,
  color,
  className = "w-3.5 h-3.5",
}) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    className={`${className} shrink-0`}
    aria-hidden="true"
  >
    <rect
      x="1.25"
      y="2"
      width="13.5"
      height="12"
      rx="2.5"
      stroke={color}
      strokeWidth="1.25"
    />
    <text
      x="8"
      y="10.7"
      textAnchor="middle"
      fill={color}
      fontSize={label.length >= 3 ? "5.4" : "6.8"}
      fontWeight="700"
      fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    >
      {label}
    </text>
  </svg>
);

const PythonSvg: React.FC<{ className?: string }> = ({
  className = "w-3.5 h-3.5",
}) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    className={`${className} shrink-0`}
    aria-hidden="true"
  >
    <path
      d="M7.9 1.75c-2.2 0-2.6.95-2.6 2.1v1.4h3.6v.6H4.1c-1.35 0-2.35.85-2.35 2.4 0 1.55.85 2.45 2.1 2.45h.95V9.1c0-1.15.9-2.05 2.1-2.05h3.15c.95 0 1.65-.7 1.65-1.65V3.85c0-1.25-1.15-2.1-3.8-2.1Z"
      stroke="var(--icon-python)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="6.5" cy="3.65" r="0.65" fill="var(--icon-python)" />
    <path
      d="M8.1 14.25c2.2 0 2.6-.95 2.6-2.1v-1.4H7.1v-.6h4.8c1.35 0 2.35-.85 2.35-2.4 0-1.55-.85-2.45-2.1-2.45h-.95v1.6c0 1.15-.9 2.05-2.1 2.05H5.95c-.95 0-1.65.7-1.65 1.65v1.55c0 1.25 1.15 2.1 3.8 2.1Z"
      stroke="var(--icon-js)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="9.5" cy="12.35" r="0.65" fill="var(--icon-js)" />
  </svg>
);

const RustSvg: React.FC<{ className?: string }> = ({
  className = "w-3.5 h-3.5",
}) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    className={`${className} shrink-0`}
    aria-hidden="true"
  >
    <circle
      cx="8"
      cy="8"
      r="4.75"
      stroke="var(--icon-rust)"
      strokeWidth="1.25"
    />
    <path
      d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.05 1.05M11.55 11.55l1.05 1.05M12.6 3.4l-1.05 1.05M4.45 11.55L3.4 12.6"
      stroke="var(--icon-rust)"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <text
      x="8"
      y="10.2"
      textAnchor="middle"
      fill="var(--icon-rust)"
      fontSize="6.4"
      fontWeight="700"
      fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    >
      R
    </text>
  </svg>
);

const MarkdownSvg: React.FC<{ className?: string }> = ({
  className = "w-3.5 h-3.5",
}) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    className={`${className} shrink-0`}
    aria-hidden="true"
  >
    <rect
      x="1.25"
      y="2.5"
      width="13.5"
      height="11"
      rx="2"
      stroke="var(--icon-md)"
      strokeWidth="1.2"
    />
    <path
      d="M3.6 10.7V5.4l2.1 2.5 2.1-2.5v5.3M11.6 5.4v5.1m0 0-1.5-1.6m1.5 1.6 1.5-1.6"
      stroke="var(--icon-md)"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export interface FileIconProps {
  fileName: string;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({
  fileName,
  className = "w-3.5 h-3.5",
}) => {
  const kind = getFileIconKind(fileName);

  switch (kind) {
    case "python":
      return <PythonSvg className={className} />;
    case "rust":
      return <RustSvg className={className} />;
    case "cpp":
      return (
        <CompactBadgeIcon
          label="C++"
          color="var(--icon-cpp)"
          className={className}
        />
      );
    case "c":
      return (
        <CompactBadgeIcon
          label="C"
          color="var(--icon-c)"
          className={className}
        />
      );
    case "header":
      return (
        <CompactBadgeIcon
          label="H"
          color="var(--icon-css)"
          className={className}
        />
      );
    case "typescript":
      return (
        <CompactBadgeIcon
          label="TS"
          color="var(--icon-ts)"
          className={className}
        />
      );
    case "javascript":
      return (
        <CompactBadgeIcon
          label="JS"
          color="var(--icon-js)"
          className={className}
        />
      );
    case "go":
      return (
        <CompactBadgeIcon
          label="GO"
          color="var(--icon-go)"
          className={className}
        />
      );
    case "java":
      return (
        <CompactBadgeIcon
          label="JV"
          color="var(--icon-java)"
          className={className}
        />
      );
    case "json":
      return (
        <Braces
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-json)" }}
        />
      );
    case "html":
      return (
        <Code2
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-html)" }}
        />
      );
    case "css":
      return (
        <Hash
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-css)" }}
        />
      );
    case "markdown":
      return <MarkdownSvg className={className} />;
    case "shell":
      return (
        <FileTerminal
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-shell)" }}
        />
      );
    case "config":
      return (
        <Settings2
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-config)" }}
        />
      );
    case "git":
      return (
        <GitBranch
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-git)" }}
        />
      );
    case "sql":
      return (
        <Database
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-sql)" }}
        />
      );
    case "image":
      return (
        <FileImage
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-image)" }}
        />
      );
    case "lock":
      return (
        <FileLock2
          className={`${className} shrink-0 text-[var(--text-muted)]`}
        />
      );
    case "data":
      return (
        <FileSpreadsheet
          className={`${className} shrink-0`}
          style={{ color: "var(--icon-shell)" }}
        />
      );
    case "text":
      return (
        <FileText className={`${className} shrink-0 text-[var(--text-muted)]`} />
      );
    default:
      return fileName.includes(".") ? (
        <FileCode className={`${className} shrink-0 text-[var(--text-muted)]`} />
      ) : (
        <File className={`${className} shrink-0 text-[var(--text-muted)]`} />
      );
  }
};
