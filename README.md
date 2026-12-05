# DSH 会话重排 UI 插件包（Recency UI Bundle）

两个适用于 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/DeepSeek-Harness) 的 Web UI 插件，解决「会话多了不好找、工作区顺序不反映活跃度」的问题。

> 实测环境：DSH NEXT 2.0.24-next / core bundle 0.2.2-rc.5（macOS + Windows 桌面端）。
> 纯前端 UI 插件，无依赖、无构建步骤、无外部网络请求，Windows / macOS 通用。

## 包含什么

| 插件 | 功能 |
|---|---|
| `dsh-recent-sessions` | 左侧栏新增「**最近对话 / Recent**」面板：跨所有工作区，按 `updatedAt` 从新到旧列出会话，带相对时间标签，点击即可打开任意会话。支持中英文。 |
| `dsh-reorder-workspaces` | 左侧栏底部（「远程控制」上方）新增「**重排工作区 / Reorder**」按钮：按工作区内会话的最近活跃时间重排分组；每次页面加载时也会**自动执行一次**。支持中英文。 |

两个插件都是可选项，互不影响：可以只装其中一个。

## 在 Windows DSH 上安装

### 方式 A：通过插件管理界面（推荐）

1. 下载本仓库：点右上角 **Code → Download ZIP**，解压到一个固定目录（例如 `C:\dsh-recency-ui-bundle`）。
2. 打开 DSH 桌面端 → 左侧栏 **Plugins（插件）** → **Add plugin / 添加插件** → 选择**本地目录**。
3. 依次添加下面两个目录（每次选一个）：
   - `C:\dsh-recency-ui-bundle\plugins\dsh-recent-sessions`
   - `C:\dsh-recency-ui-bundle\plugins\dsh-reorder-workspaces`
4. 添加后在插件列表里确认两行都已**启用**（若显示 disabled，点启用）。
5. 按提示重启 DSH（部分版本首次加载客户端插件需要刷新/重启）。
6. 验证：左侧栏出现「最近对话 / Recent」入口；底部出现「重排工作区 / Reorder」按钮。

### 方式 B：通过 agent 安装（在 DSH 会话里说）

把仓库克隆到本机后，在 DSH 里对 agent 说：

> 用 plugin_manager install_bundle 安装本地目录 `C:\dsh-recency-ui-bundle\plugins\dsh-recent-sessions` 和 `C:\dsh-recency-ui-bundle\plugins\dsh-reorder-workspaces`，并启用它们。

### 卸载

在 **Plugins** 列表里禁用或直接移除对应 bundle 即可；工作区顺序由 DSH 自身持久化，卸载插件不会删除会话数据。

## 在 macOS 上的开发来源

本仓库是从本机已安装的两个本地 bundle 原样导出：

```
~/Library/CloudStorage/SynologyDrive-AI同步/DSH/plugins/dsh-recent-sessions
~/Library/CloudStorage/SynologyDrive-AI同步/DSH/plugins/dsh-reorder-workspaces
```

## 目录结构

```
dsh-recency-ui-bundle/
├── plugins/
│   ├── dsh-recent-sessions/       # 最近对话面板
│   │   ├── package.json
│   │   ├── cordis.patch.yml
│   │   ├── index.js               # Host half（空实现）
│   │   ├── client.js              # Client half：React 面板与 slot 注册
│   │   ├── icon.svg
│   │   ├── locale/{en,zh}.json
│   │   └── docs/DETAIL.md
│   └── dsh-reorder-workspaces/    # 一键重排 / 启动自动重排
│       └── （同上结构）
└── README.md
```

## 兼容性说明

- 仅使用 DSH 公开的 Client slot 与 workspace/session API（`ctx.slots`、`ctx.locale`、`ctx.workspaces.insertBefore` 等），不改动 DSH 安装包本身。
- 「最近对话」只做展示，不改变内置工作区浏览器的排序；「重排工作区」通过公开 API 修改顺序并持久化。
- 灰/空白会话与 subagent 子会话不会出现在「最近对话」列表中。

## 许可

MIT — 详见 [LICENSE](LICENSE)。图标为本项目原创 SVG。
