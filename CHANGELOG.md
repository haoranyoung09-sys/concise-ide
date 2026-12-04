# Changelog

All notable changes to **Concise IDE** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Bilingual documentation (`README.md` / `README.en.md`) with UI showcase screenshots and animated FIM demo GIF.
- Cross-platform GitHub Actions CI (`ci.yml`) and automated Tauri v2 Release workflow (`release.yml`) for Windows, macOS, and Linux.
- Open-source repository templates (`LICENSE`, `CONTRIBUTING.md`, Issue & PR templates).

### Changed
- Unified application branding and package metadata to **Concise IDE** (`package.json`, `tauri.conf.json`, `Cargo.toml`, `index.html`).

## [0.1.0] - 2026-12-03

### Added
- Initial **Tauri 2 (Rust) + React 19 + Monaco Editor** cross-platform desktop workbench.
- Minimalist **Dark** and **Light** themes with resizable 3-pane layout.
- Workspace file explorer (lazy loading, inline create/rename/delete, dirty indicator, `.gitignore`-aware `Ctrl+P` Quick Open).
- Built-in multi-tab PTY terminal (`portable-pty` + `xterm.js`).
- Local **Ollama dual-model** settings & health monitoring with auto-discovery (`/api/tags`).
- **Ollama FIM** inline ghost-text completion provider with debounce, cancellation, caching, and multi-model template adaptation (`Qwen-Coder`, `CodeGemma`, `StarCoder`, `CodeLlama`, `DeepSeek-Coder`).
- Built-in **Git Source Control** panel (`init`, `stage`, `unstage`, `discard`, `commit`, `pull`, `push`, recent commit log).
- Isolated personal settings persistence via OS config dir or `CONCISE_IDE_SETTINGS_PATH`.
