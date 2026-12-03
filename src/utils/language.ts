export function detectLanguage(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  const baseName = normalized.split("/").pop()?.toLowerCase() ?? "";

  if (baseName === "cmakelists.txt") return "cmake";
  if (baseName === "dockerfile") return "dockerfile";
  if (baseName === "makefile") return "shell";

  const ext = baseName.includes(".") ? baseName.split(".").pop() ?? "" : "";

  const map: Record<string, string> = {
    py: "python",
    pyi: "python",
    pyw: "python",
    rs: "rust",
    c: "c",
    h: "cpp",
    cc: "cpp",
    cpp: "cpp",
    cxx: "cpp",
    hh: "cpp",
    hpp: "cpp",
    hxx: "cpp",
    inl: "cpp",
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    json: "json",
    jsonc: "json",
    toml: "ini",
    yaml: "yaml",
    yml: "yaml",
    md: "markdown",
    markdown: "markdown",
    html: "html",
    htm: "html",
    css: "css",
    scss: "scss",
    xml: "xml",
    sh: "shell",
    bash: "shell",
    zsh: "shell",
    ps1: "powershell",
    sql: "sql",
    go: "go",
    java: "java",
    cmake: "cmake",
    ini: "ini",
    cfg: "ini",
  };

  return map[ext] ?? "plaintext";
}

export function getFileName(filePath: string): string {
  const parts = filePath.replace(/\\/g, "/").split("/");
  return parts[parts.length - 1] || filePath;
}

export function getParentDir(filePath: string): string {
  const sep = filePath.includes("\\") ? "\\" : "/";
  const idx = filePath.lastIndexOf(sep);
  return idx > 0 ? filePath.slice(0, idx) : filePath;
}

export function joinPath(dir: string, name: string): string {
  const sep = dir.includes("\\") ? "\\" : "/";
  const cleanDir = dir.endsWith("\\") || dir.endsWith("/") ? dir.slice(0, -1) : dir;
  return `${cleanDir}${sep}${name}`;
}
