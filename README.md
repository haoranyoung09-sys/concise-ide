<div align="center">

<img src="docs/assets/logo.png" alt="Concise IDE Logo" width="88" height="88" />

# Concise IDE

**极简、轻量、本地优先的跨平台 AI IDE**

基于 **Tauri 2 (Rust) + React 19 + Monaco Editor** 构建，深度集成 **本地 Ollama 双模型架构（FIM 行内补全 + Agent 交互）**，专注 **Python / C++ / Rust** 日常研发体验。

[简体中文](README.md) · [English](README.en.md)

[![Release](https://img.shields.io/github/v/release/haoranyoung09-sys/concise-ide?include_prereleases&style=flat-square&color=18181b&label=Release)](https://github.com/haoranyoung09-sys/concise-ide/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/haoranyoung09-sys/concise-ide/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/haoranyoung09-sys/concise-ide/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-52525b?style=flat-square)](#-下载与安装)
[![Tauri 2](https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Ollama](https://img.shields.io/badge/AI-Local%20Ollama-18181b?style=flat-square)](https://ollama.com/)
[![License: MIT](https://img.shields.io/github/license/haoranyoung09-sys/concise-ide?style=flat-square&color=22c55e)](LICENSE)

[下载安装包](#-下载与安装) · [功能演示](#-功能演示) · [源码构建](#方式二从源码构建运行) · [Ollama 双模型配置](#-ollama-双模型配置指南) · [开发路线图](#-开发路线图)

</div>

---

## ✨ 界面预览

<div align="center">
  <img src="docs/assets/preview-dark.png" alt="Concise IDE 深色主题主界面" width="100%" />
  <p><sub>哑光深色主题（Dark）— 文件树 Git 徽标 · Monaco 编辑器与 Ollama FIM 幽灵补全 · 多标签原生 PTY 终端 · AI 状态侧边栏</sub></p>
</div>

<details>
<summary><b>查看浅色主题（Light）+ Git 面板 & 设置中心截图</b></summary>
<br />

<div align="center">
  <img src="docs/assets/preview-light.png" alt="Concise IDE 浅色主题与 Git 面板" width="100%" />
  <p><sub>简洁亮白主题（Light）— 内置 Git 源代码管理（暂存、提交、Pull/Push、历史提交）与 Rust 代码编辑</sub></p>
  <br />
  <img src="docs/assets/preview-settings.png" alt="Concise IDE Ollama 双模型设置中心" width="92%" />
  <p><sub>设置中心 — 自动检测本地 Ollama 模型，一键绑定 FIM 与 Agent 双模型</sub></p>
</div>

</details>

---

## 🎬 功能演示

> **本地 Ollama FIM 行内幽灵补全 + 内置 PTY 终端即时运行**
> 100% 本地推理，零云端代码上传；输入代码自动触发低延迟浅色幽灵补全，按 `Tab` 一键接受并直接在底部终端验证结果。

<div align="center">
  <img src="docs/assets/demo-fim.gif" alt="Concise IDE FIM 行内补全与终端运行演示" width="92%" />
</div>

---

## 🚀 核心特性

| 特性模块 | 能力说明 |
| --- | --- |
| **本地 Ollama 双模型架构** | 支持将 **行内自动填充 (FIM)** 与 **侧边栏交互 (Agent)** 分别绑定到不同的本地 Ollama 模型；自动探活（`/api/version`）、定时与切窗重连、一键拉取 `/api/tags` 本地模型快速绑定。 |
| **多格式 FIM 幽灵补全引擎** | 内置 Monaco 行内补全提供器，支持可配置防抖、请求自动取消、结果缓存与离线冷却；自动适配标准 Ollama `suffix` API 以及 **Qwen-Coder / CodeGemma / StarCoder / CodeLlama / DeepSeek-Coder** 模板，自动清洗停止词、回声与后缀重叠。 |
| **原生轻量桌面体验** | 基于 **Tauri 2 + Rust** 后端，告别 Electron 高内存占用；提供哑光深色（Dark）与简洁亮白（Light）双主题，三栏尺寸可自由拖拽。 |
| **完整工作区与快速跳转** | 懒加载文件树（新建文件/文件夹、行内重命名、删除、未保存脏标记），`Ctrl+P` 快速打开由 Rust `ignore` 引擎驱动，自动遵循 `.gitignore`。 |
| **内置 Git 源代码管理** | 活动栏与状态栏实时展示分支与变更计数，文件树带 `A/M/D/U` 状态标记；支持初始化仓库、单文件/批量暂存与取消暂存、放弃更改、`Ctrl+Enter` 提交、Pull / Push 与最近提交记录。 |
| **跨平台多标签 PTY 终端** | 基于 `portable-pty` + `xterm.js`，Windows 默认启动 PowerShell，macOS/Linux 自动跟随 `$SHELL`，支持多标签切换、尺寸自适应与主题联动。 |
| **个人配置隔离** | 默认持久化至系统配置目录，同时支持通过 `CONCISE_IDE_SETTINGS_PATH` 环境变量指向外部 `settings.json`，避免本地模型名与工作区路径污染 Git 仓库。 |

---

## 📦 下载与安装

### 方式一：下载预编译安装包（推荐）

前往 [**GitHub Releases**](https://github.com/haoranyoung09-sys/concise-ide/releases) 下载对应平台的最新安装包：

| 操作系统 | 架构 | 安装包格式 | 说明 |
| --- | --- | --- | --- |
| **Windows 10 / 11** | x64 | `.msi` / `.exe` (NSIS) | 双击安装，依赖系统内置 WebView2 |
| **macOS** | Apple Silicon (`aarch64`) / Intel (`x64`) | `.dmg` | 拖拽 `Concise IDE.app` 至 Applications |
| **Linux** | x64 | `.AppImage` / `.deb` | 赋予可执行权限后直接运行或 `dpkg -i` 安装 |

> [!TIP]
> 仓库已内置 `.github/workflows/release.yml` 跨平台发布流水线。维护者推送版本标签（例如 `git tag v0.1.0 && git push origin v0.1.0`）或在 Actions 页面手动触发 `Release` 工作流，即可自动构建并发布 Windows / macOS / Linux 三端安装包。

### 方式二：从源码构建运行

#### 环境要求

- **Node.js** >= 20（推荐使用 `npm`）
- **Rust Toolchain** >= 1.80（通过 [rustup](https://rustup.rs/) 安装）
- **Tauri 2 系统依赖**：参考 [Tauri 官方前置环境文档](https://v2.tauri.app/start/prerequisites/)
- **Ollama**（可选，用于本地 AI 补全与对话）：[ollama.com](https://ollama.com/)

#### 启动开发模式

```bash
# 1. 克隆仓库
git clone https://github.com/haoranyoung09-sys/concise-ide.git
cd concise-ide

# 2. 安装前端依赖（Windows PowerShell 如遇脚本执行策略限制请使用 npm.cmd）
npm install --legacy-peer-deps

# 3. 启动桌面端开发模式（自动拉起 Vite 与 Tauri Rust 窗口）
npm run tauri dev
```

#### 本地打包桌面安装包

```bash
npm run tauri build
```

构建产物位于 `src-tauri/target/release/bundle/`。

---

## 🤖 Ollama 双模型配置指南

1. 安装并启动 [Ollama](https://ollama.com/)，默认监听 `http://127.0.0.1:11434`。
2. 拉取适合**低延迟补全 (FIM)** 与 **深度推理 (Agent)** 的本地模型，例如：

```bash
# 轻量高速 FIM 行内补全模型（任选其一）
ollama pull qwen2.5-coder:1.5b
# 或 ollama pull codegemma:2b
# 或 ollama pull starcoder2:3b

# 侧边栏 Agent 对话模型（按显存选择）
ollama pull qwen2.5-coder:7b
# 或 ollama pull deepseek-coder-v2:16b
```

3. 在 Concise IDE 中按 `Ctrl + ,` 打开 **设置 → Ollama 模型**：
   - 点击 **检测** 自动拉取本地已安装模型列表；
   - 点击模型卡片上的 `FIM` / `Agent` 按钮一键绑定；
   - 可自定义补全防抖延迟（默认 `280ms`）与开关状态。

### 个人配置路径隔离

默认配置保存在系统配置目录下的 `IDE/settings.json`。如需在团队协作或多环境间独立管理配置，可设置环境变量：

```bash
# Linux / macOS
export CONCISE_IDE_SETTINGS_PATH="$HOME/.config/concise-ide/my-settings.json"

# Windows PowerShell
$env:CONCISE_IDE_SETTINGS_PATH = "D:\configs\concise-ide-settings.json"
```

---

## ⌨️ 常用快捷键

| 快捷键（Windows / Linux） | 快捷键（macOS） | 功能 |
| --- | --- | --- |
| `Ctrl + S` | `Cmd + S` | 保存当前文件 |
| `Ctrl + P` | `Cmd + P` | 快速打开工作区文件 |
| `Ctrl + B` | `Cmd + B` | 切换左侧边栏 |
| `Ctrl + Shift + G` | `Cmd + Shift + G` | 打开 Git 源代码管理面板 |
| `Ctrl + L` | `Cmd + L` | 切换右侧 AI 侧边栏 |
| ``Ctrl + ` `` | ``Cmd + ` `` | 显示 / 隐藏底部终端面板 |
| ``Ctrl + Shift + ` `` | ``Cmd + Shift + ` `` | 新建终端标签页 |
| `Tab` | `Tab` | 接受 AI 行内补全 |
| `Alt + \` | `Option + \` | 手动触发 AI 行内补全 |
| `Ctrl + ,` | `Cmd + ,` | 打开设置中心 |
| `Ctrl + Enter` | `Cmd + Enter` | 在 Git 提交框中快速提交 |

---

## 🏗️ 技术架构

```mermaid
flowchart LR
  subgraph Frontend["Frontend · React 19 + TypeScript + Zustand"]
    UI["Workbench UI\nTitleBar / FileTree / GitPanel / Settings"]
    Monaco["Monaco Editor\nCustom Themes + FIM Inline Provider"]
    Xterm["xterm.js\nMulti-Tab Terminal"]
  end

  subgraph Backend["Tauri 2 Rust Core (src-tauri)"]
    FS["fs commands\nignore walker & CRUD"]
    PTY["pty commands\nportable-pty sessions"]
    GIT["git commands\nstatus / stage / commit / sync"]
    OLLAMA["ollama commands\nhealth / tags / FIM adapter & cancel"]
    CFG["settings commands\nCONCISE_IDE_SETTINGS_PATH"]
  end

  subgraph Local["Local Environment"]
    Disk["Workspace Files & Git Repo"]
    Shell["PowerShell / Bash / Zsh"]
    OllamaSvc["Ollama Local Server\n(127.0.0.1:11434)"]
  end

  UI <--> FS & GIT & CFG
  Monaco <--> OLLAMA
  Xterm <--> PTY
  FS & GIT <--> Disk
  PTY <--> Shell
  OLLAMA <--> OllamaSvc
```

### 目录结构

```text
concise-ide/
├── .github/                  # CI 测试、跨平台 Release 流水线与 Issue/PR 模板
├── docs/assets/              # README 预览截图与交互演示 GIF
├── src/                      # React + TypeScript 前端应用
│   ├── components/           # 工作台组件（FileTree, GitPanel, EditorArea, TerminalPanel, SettingsModal...）
│   ├── services/             # Tauri IPC 调用封装
│   ├── stores/               # Zustand 全局状态管理
│   ├── styles/               # 深/浅色极简主题变量与样式
│   └── utils/                # Monaco 主题配置、FIM Provider 与语言识别
└── src-tauri/                # Tauri 2 Rust 后端
    ├── icons/                # 应用图标资源
    └── src/commands/         # fs / git / ollama / pty / settings 原生命令与单元测试
```

---

## 🗺️ 开发路线图

- [x] **Milestone 1：基础工作台底座**
  - 三栏可拖拽布局、哑光深色 / 简洁浅色双主题
  - 本地文件树、CRUD、多标签 Monaco 编辑器与 `Ctrl+P` 快速跳转
  - 跨平台多标签内置 PTY 终端与设置中心持久化
- [x] **Milestone 2（阶段 1）：Ollama 本地 FIM 行内补全引擎**
  - 自动发现本地模型、FIM/Agent 双模型绑定、多模型协议兼容、请求取消与补全清洗
- [x] **Milestone 3（阶段 1）：内置 Git 源代码管理面板**
  - 分支与变更统计、文件树状态徽标、暂存/取消暂存、放弃更改、提交、Pull/Push 与最近提交历史
- [x] **跨平台 CI 与自动化 Release 打包流水线**
- [ ] **Milestone 2（阶段 2）：侧边栏流式 Agent 对话与 Diff 应用**
- [ ] **Milestone 3（阶段 2）：Python / C++ / Rust LSP 语言服务集成**
- [ ] **Milestone 4：全局搜索替换、DAP 调试器与扩展机制**

---

## 🤝 参与贡献

欢迎提交 Issue 报告问题、提出新功能建议，或直接发起 Pull Request！请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 了解开发环境配置与提交流程。

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源。
