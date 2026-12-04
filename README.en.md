<div align="center">

<img src="docs/assets/logo.png" alt="Concise IDE Logo" width="88" height="88" />

# Concise IDE

**A Minimalist, Lightweight, Local-First Cross-Platform AI IDE**

Built with **Tauri 2 (Rust) + React 19 + Monaco Editor**, featuring a **Local Ollama Dual-Model Architecture (FIM Inline Completion + Agent)** tailored for **Python / C++ / Rust** development.

[简体中文](README.md) · [English](README.en.md)

[![Release](https://img.shields.io/github/v/release/haoranyoung09-sys/concise-ide?include_prereleases&style=flat-square&color=18181b&label=Release)](https://github.com/haoranyoung09-sys/concise-ide/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/haoranyoung09-sys/concise-ide/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/haoranyoung09-sys/concise-ide/actions/workflows/ci.yml)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-52525b?style=flat-square)](#-download--installation)
[![Tauri 2](https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Ollama](https://img.shields.io/badge/AI-Local%20Ollama-18181b?style=flat-square)](https://ollama.com/)
[![License: MIT](https://img.shields.io/github/license/haoranyoung09-sys/concise-ide?style=flat-square&color=22c55e)](LICENSE)

[Download](#-download--installation) · [Live Demo](#-live-demo) · [Build from Source](#option-2-build-from-source) · [Ollama Setup](#-ollama-dual-model-setup) · [Roadmap](#-roadmap)

</div>

---

## ✨ Screenshots

<div align="center">
  <img src="docs/assets/preview-dark.png" alt="Concise IDE Dark Theme" width="100%" />
  <p><sub>Matte Dark Theme — File Tree with Git badges · Monaco Editor with Ollama FIM Ghost Text · Multi-Tab PTY Terminal · AI Status Sidebar</sub></p>
</div>

<details>
<summary><b>View Light Theme + Git Panel & Settings Modal</b></summary>
<br />

<div align="center">
  <img src="docs/assets/preview-light.png" alt="Concise IDE Light Theme & Git Panel" width="100%" />
  <p><sub>Crisp Light Theme — Integrated Git Source Control (stage, commit, pull/push, history) with Rust editing</sub></p>
  <br />
  <img src="docs/assets/preview-settings.png" alt="Concise IDE Ollama Dual-Model Settings" width="92%" />
  <p><sub>Settings Modal — Auto-discover local Ollama models with one-click FIM & Agent binding</sub></p>
</div>

</details>

---

## 🎬 Live Demo

> **100% Local Ollama FIM Inline Completion + Built-in PTY Terminal**
> Zero cloud telemetry. Ghost-text completions appear as you type; press `Tab` to accept and immediately test in the integrated terminal.

<div align="center">
  <img src="docs/assets/demo-fim.gif" alt="Concise IDE FIM Inline Completion Demo" width="92%" />
</div>

---

## 🚀 Key Features

- **Local Ollama Dual-Model Architecture**: Independently bind a fast **FIM** model for inline ghost-text completions and a reasoning **Agent** model for sidebar interactions. Automatically detects Ollama health (`/api/version`) and lists installed local models (`/api/tags`).
- **Smart Multi-Format FIM Engine**: Context-aware Monaco inline completions with configurable debounce, automatic in-flight cancellation, caching, and offline cooldown. Supports standard Ollama `suffix` mode plus automatic fallback templates for **Qwen-Coder, CodeGemma, StarCoder, CodeLlama, and DeepSeek-Coder**, including echo/overlap cleanup.
- **Native & Lightweight (Tauri 2 + Rust)**: Fast startup and low memory footprint compared to Electron, with distraction-free Matte Dark and Crisp Light themes and resizable 3-pane layout.
- **Full Workspace Management**: Lazy-loaded file explorer with inline create/rename/delete, dirty indicators, multi-tab editing, and `.gitignore`-aware `Ctrl+P` Quick Open powered by Rust's `ignore` crate.
- **Built-in Git Source Control**: Live branch & change counters, file tree status indicators (`A/M/D/U`), `git init`, stage/unstage, discard changes, `Ctrl+Enter` commit, pull/push, and recent commit history.
- **Cross-Platform Multi-Tab PTY Terminal**: Powered by `portable-pty` and `xterm.js` (PowerShell on Windows, `$SHELL`/bash on macOS & Linux) with theme synchronization.
- **Isolated User Settings**: Stored in your OS config directory by default, or redirected via `CONCISE_IDE_SETTINGS_PATH` so personal model names and workspace paths never leak into your Git repositories.

---

## 📦 Download & Installation

### Option 1: Prebuilt Installers (Recommended)

Download the latest release for your OS from [**GitHub Releases**](https://github.com/haoranyoung09-sys/concise-ide/releases):

| OS | Architecture | Format |
| --- | --- | --- |
| **Windows 10 / 11** | x64 | `.msi` / `.exe` (NSIS) |
| **macOS** | Apple Silicon (`aarch64`) / Intel (`x64`) | `.dmg` |
| **Linux** | x64 | `.AppImage` / `.deb` |

### Option 2: Build from Source

#### Prerequisites

- **Node.js** >= 20
- **Rust** >= 1.80 via [rustup](https://rustup.rs/)
- **Tauri 2 system dependencies**: see [Tauri Prerequisites](https://v2.tauri.app/start/prerequisites/)
- **Ollama** (optional, for local AI completion): [ollama.com](https://ollama.com/)

#### Development & Packaging

```bash
git clone https://github.com/haoranyoung09-sys/concise-ide.git
cd concise-ide

# Install frontend dependencies
npm install --legacy-peer-deps

# Launch desktop dev mode (Vite + Tauri Rust)
npm run tauri dev

# Build production installer bundles
npm run tauri build
```

---

## 🤖 Ollama Dual-Model Setup

1. Install and start [Ollama](https://ollama.com/) (default endpoint: `http://127.0.0.1:11434`).
2. Pull a fast FIM model and a chat/Agent model:

```bash
ollama pull qwen2.5-coder:1.5b   # Fast FIM inline completion
ollama pull qwen2.5-coder:7b     # Sidebar Agent model
```

3. Press `Ctrl + ,` (`Cmd + ,` on macOS) in Concise IDE, open **Ollama Models**, click **Check**, and click `FIM` / `Agent` next to any discovered local model to bind it.

---

## ⌨️ Keyboard Shortcuts

| Windows / Linux | macOS | Action |
| --- | --- | --- |
| `Ctrl + S` | `Cmd + S` | Save current file |
| `Ctrl + P` | `Cmd + P` | Quick open workspace file |
| `Ctrl + B` | `Cmd + B` | Toggle left sidebar |
| `Ctrl + Shift + G` | `Cmd + Shift + G` | Open Git panel |
| `Ctrl + L` | `Cmd + L` | Toggle AI sidebar |
| ``Ctrl + ` `` | ``Cmd + ` `` | Toggle terminal panel |
| ``Ctrl + Shift + ` `` | ``Cmd + Shift + ` `` | Create new terminal tab |
| `Tab` | `Tab` | Accept inline AI completion |
| `Alt + \` | `Option + \` | Manually trigger AI completion |
| `Ctrl + ,` | `Cmd + ,` | Open Settings |
| `Ctrl + Enter` | `Cmd + Enter` | Commit staged changes (in Git panel) |

---

## 🗺️ Roadmap

- [x] **Milestone 1**: Core 3-pane workbench, dual themes, file explorer, Quick Open, multi-tab PTY terminal, isolated settings
- [x] **Milestone 2 (Phase 1)**: Local Ollama FIM inline completion engine with multi-model template adapter & request cancellation
- [x] **Milestone 3 (Phase 1)**: Integrated Git source control panel (status, stage, commit, pull/push, recent history)
- [x] **CI/CD**: Automated cross-platform CI & GitHub Release builds (Windows / macOS / Linux)
- [ ] **Milestone 2 (Phase 2)**: Streaming Agent chat & interactive Diff apply in AI sidebar
- [ ] **Milestone 3 (Phase 2)**: Python / C++ / Rust LSP integration
- [ ] **Milestone 4**: Workspace search & replace, DAP debugger, and extensibility

---

## 🤝 Contributing & License

Contributions are welcome! Please check [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

Released under the [MIT License](LICENSE).
