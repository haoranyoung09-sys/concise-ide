# Contributing to Concise IDE

感谢你对 **Concise IDE** 的关注与支持！欢迎任何形式的贡献，包括 Bug 报告、功能建议、文档完善和代码 PR。

## 开发环境准备

1. 安装 [Node.js >= 20](https://nodejs.org/) 与 [Rust Toolchain >= 1.80](https://rustup.rs/)。
2. 按 [Tauri v2 前置依赖指南](https://v2.tauri.app/start/prerequisites/) 安装系统构建库。
3. Fork 本仓库并克隆到本地：

```bash
git clone https://github.com/<your-username>/concise-ide.git
cd concise-ide
npm install --legacy-peer-deps
npm run tauri dev
```

## 提交前检查

在发起 Pull Request 前，请确保本地检查全部通过：

```bash
# 1. 前端类型检查与生产构建
npm run build

# 2. Rust 后端单元测试与格式检查
cd src-tauri
cargo test
cargo fmt --check
```

## 提交规范

推荐使用 [Conventional Commits](https://www.conventionalcommits.org/) 格式：

- `feat:` 新功能（如 `feat: add streaming agent sidebar`）
- `fix:` Bug 修复（如 `fix: prevent fim overlap on utf-8 suffix`）
- `docs:` 文档与 README 更新
- `refactor:` 代码重构
- `chore:` 构建、CI 或依赖维护

## 注意事项

- 请勿将个人本地配置文件、Ollama 模型名或本机路径提交到仓库（可使用 `CONCISE_IDE_SETTINGS_PATH` 隔离本地配置）。
- 单个 PR 建议聚焦单一主题，并在描述中附带截图或验证步骤以便评审。
