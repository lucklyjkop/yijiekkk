# 异界转生录前端

异界转生录前端是一个基于 Vue 3 和 Vite 的奇幻 TRPG / 互动叙事客户端。项目包含 Web 版构建，并保留 Electron 桌面端与 Capacitor Android 端的构建入口。

## 功能概览

- 角色创建、种族/时代/出生地/天赋选择流程
- 主线跑团、互动叙事、变量系统、世界书和预设管理
- 主 API、记忆系统、文生图/文生视频、ComfyUI 工作流配置
- 存档导入导出、DLC/地图/种族包管理
- 登录、云存档、工坊、在线人数、多人与外观商城等线上服务入口
- Web、Electron、Capacitor Android 多端构建脚本

## 技术栈

- Vue 3
- Vite 5
- Pinia
- Three.js
- Mermaid / Marked / Highlight.js
- Electron 33
- Capacitor 6

## 目录结构

```text
.
├── src/                 # 前端业务源码
│   ├── assets/          # 应用内静态资源
│   ├── components/      # Vue 组件
│   ├── composables/     # 组合式逻辑
│   ├── plugins/         # 前端插件桥接
│   ├── stores/          # Pinia 状态
│   └── utils/           # 工具函数
├── public/              # 直接复制到构建产物的公共资源
├── electron/            # Electron 主进程、预加载与更新桥
├── scripts/             # 图标生成、发布包脚本
├── build/               # Electron 构建图标
├── resources/           # Capacitor / 应用图标与启动图资源
├── 内置世界书预设/      # 随前端打包的默认世界书与预设 JSON
├── dtfy5d.jpg           # 开始页 / 设置页背景资源
├── holy_maiden_*.jpg/png # 圣女助手相关根级资源
├── fanren_map.json      # 内置地图数据
├── index.html
├── vite.config.js
├── capacitor.config.json
└── package.json
```

## 快速开始

环境要求：

- Node.js 18 或更高版本
- npm 9 或更高版本

安装依赖：

```bash
npm install
```

启动开发服务器：

```bash
npm run dev
```

构建 Web 版本：

```bash
npm run build
```

本地预览构建结果：

```bash
npm run preview
```

## 多端构建

Electron 开发：

```bash
npm run electron:dev
```

Electron 打包：

```bash
npm run electron:pack
```

Capacitor Android 同步：

```bash
npm run android:sync
```

Android 构建脚本需要 Android Studio / Gradle 环境，并且当前开源包没有包含原项目的 Android 工程目录。如需发布 APK，请在本仓库中重新初始化或补充对应平台工程。

## 环境变量

复制 `.env.example` 为 `.env` 后按需填写：

```bash
cp .env.example .env
```

当前示例包含：

- `VITE_DISCORD_CLIENT_ID`：Discord 登录集成使用的客户端 ID
- `VITE_BASE_PATH`：部署到子路径时覆盖 Vite base
- `VITE_APP_VERSION`：构建时注入的版本号

不要提交真实 API Key、代理密码、签名证书或本地 `.env` 文件。

## 后端与线上服务

本目录只整理了前端源码，不包含后端服务、管理后台、数据库和部署配置。部分功能默认请求线上接口：

- `https://api.yijzsl.online/api`
- 用户登录、云存档、工坊、公告建议、在线状态、多人与商城等功能依赖后端

如果你要自托管，请将相关 API 地址改为自己的服务地址，并补充对应后端实现。

- 如需隐藏或替换线上生产域名，请在发布前搜索 `api.yijzsl.online`、`yijzsl.online` 并调整。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run build` | 构建 Web 版本到 `dist/` |
| `npm run preview` | 预览 Web 构建产物 |
| `npm run build:electron` | 构建 Electron 渲染端资源 |
| `npm run electron:dev` | 启动 Electron 开发模式 |
| `npm run electron:pack` | 打包 Windows Electron 应用 |
| `npm run build:capacitor` | 构建 Capacitor Web 资源 |
| `npm run android:sync` | 构建并同步 Android 资源 |

## 许可证

请在正式开源前补充许可证文件，例如 MIT、Apache-2.0、GPL 或自定义许可。未补充许可证前，本仓库代码与资源默认不授予开源使用权。
