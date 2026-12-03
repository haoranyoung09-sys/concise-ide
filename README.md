# Concise IDE

面向个人日常研发与团队协作的跨平台 AI IDE（Windows / Linux / macOS），基于 **Tauri 2 (Rust) + React + TypeScript + Monaco Editor** 构建，支持本地 **Ollama 双模型分工**：

- **行内自动填充 (FIM)**：在设置中心从本地 Ollama 模型列表自由绑定（支持 CodeGemma / Qwen-Coder / StarCoder / CodeLlama / DeepSeek-Coder 等 FIM 格式）
- **侧边栏交互 (Agent)**：在设置中心从本地 Ollama 模型列表自由选择对话模型
- **个人配置隔离**：默认持久化到系统配置目录，也可通过环境变量 `CONCISE_IDE_SETTINGS_PATH` 指定外部 `settings.json` 路径，避免本地模型名与工作区路径进入代码仓库
- **目标核心语言**：Python / C++ / Rust

## 快速启动

```bash
# 1. 安装前端依赖（Windows PowerShell 下如遇执行策略限制请使用 npm.cmd）
npm.cmd install --legacy-peer-deps

# 2. 启动桌面开发模式（自动拉起 Vite 与 Tauri Rust 窗口）
npm.cmd run tauri dev
```

## 当前进度

- [x] **Milestone 1：基础工作台底座**
  - 三栏可拖拽布局（资源管理器 / 多标签 Monaco 编辑器 / AI 侧边栏 / 底部多标签 PTY 终端）
  - 完整本地文件管理（打开文件夹、文件树、新建/重命名/删除、未保存脏标记、`Ctrl+P` 快速文件跳转）
  - 跨平台内置终端（`portable-pty` + `xterm.js`）
  - 设置中心与本地持久化（Ollama 连通性检测、自动拉取 `/api/tags` 本地模型列表并绑定 FIM / Agent 模型）
- [ ] **Milestone 2：Ollama 双模型 AI 引擎**（本地 FIM 行内幽灵补全 + 流式 Agent 与 Diff 修改）
- [ ] **Milestone 3：Python / C++ / Rust LSP + Git 面板**
- [ ] **Milestone 4：DAP 调试器、全局搜索替换与跨平台 CI 打包**

## 常用快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl+S` | 保存当前文件 |
| `Ctrl+P` | 快速打开工作区文件 |
| `Ctrl+B` | 切换左侧文件树 |
| `Ctrl+L` | 切换右侧 AI 侧边栏 |
| `Ctrl+\`` | 切换底部终端面板 |
| `Ctrl+,` | 打开设置（Ollama 双模型配置） |
