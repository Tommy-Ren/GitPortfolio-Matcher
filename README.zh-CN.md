# GitPortfolio Matcher

面向 GitHub 作品集匹配的本地优先 AI 助手。

[English](README.md) | 中文

## 项目说明

GitPortfolio Matcher 会分析你的 GitHub 账号，读取每个仓库的 README，生成项目摘要，按职业价值排序，并针对某个岗位推荐最适合强调的项目。

适合：

- 正在做简历的学生和应届生
- 仓库很多、需要快速筛选项目的开发者
- 需要针对不同岗位调整作品集的人

## 当前状态

当前仓库处于 MVP / beta 开发阶段。

目前已支持：

- 公共仓库
- 登录后访问的私有仓库
- README 抓取
- 本地 SQLite 缓存
- 项目摘要生成
- 通用排序
- 岗位匹配
- Markdown / JSON / 文本导出
- GitHub OAuth device flow
- 本地凭证存储

当前 AI 模式：

- `offline`
- `openai-compatible`

## 工作方式

```mermaid
flowchart LR
  A[GitHub API / OAuth] --> B[仓库同步]
  B --> C[README 缓存]
  C --> D[结构化摘要]
  D --> E[排序]
  F[岗位描述] --> G[岗位上下文解析]
  G --> H[推荐引擎]
  E --> I[报告导出]
  H --> I
```

## 快速开始

### 1. 安装

```bash
npm install
```

### 2. 初始化本地存储

```bash
repo-match init
```

### 3. GitHub 登录

使用 OAuth device flow：

```bash
repo-match auth login --client-id <github-oauth-client-id>
```

或者直接保存 Personal Access Token：

```bash
repo-match config set githubToken <your-github-token>
```

### 4. 拉取仓库与 README

```bash
repo-match fetch --user <github-username>
```

### 5. 生成项目摘要

```bash
repo-match summarize --user <github-username>
```

### 6. 按岗位匹配项目

```bash
repo-match match --user <github-username> --job ./job-description.txt
```

### 7. 导出报告

```bash
repo-match export --format markdown --output ./data/reports/recommendation.md
```

## 配置

配置可来自环境变量、本地配置文件，或 `config set`。

常用变量：

- `GITHUB_TOKEN`
- `GITHUB_USER`
- `GITHUB_CLIENT_ID`
- `AI_PROVIDER`
- `AI_API_KEY`
- `AI_MODEL`
- `AI_BASE_URL`
- `GPM_DB_PATH`
- `GPM_DATA_DIR`
- `GPM_OUTPUT_DIR`

密钥会保存在本地 `.gitportfolio-matcher/credentials.json` 中，并且在 `config show` 里会被脱敏。

## 命令

| 命令 | 作用 |
| --- | --- |
| `repo-match init` | 创建本地目录和数据库表 |
| `repo-match fetch` | 拉取仓库和 README |
| `repo-match summarize` | 生成结构化项目摘要 |
| `repo-match rank` | 按职业价值排序 |
| `repo-match match` | 按岗位描述匹配项目 |
| `repo-match export` | 导出最新分析结果 |
| `repo-match inspect` | 查看本地缓存和摘要数量 |
| `repo-match auth login` | 使用 GitHub device flow 登录 |
| `repo-match auth status` | 查看凭证状态 |
| `repo-match auth logout` | 删除本地 GitHub 凭证 |
| `repo-match config show` | 查看当前配置 |
| `repo-match config set` | 写入配置项 |

## 输出

默认会生成这些本地文件：

- `data/db.sqlite`
- `data/reports/latest-report.md`
- `data/reports/latest-report.json`
- `data/reports/latest-report.txt`
- `data/monitoring/<command>-latest.json`

## 项目结构

```text
├── src/
│   ├── cli/
│   ├── config/
│   ├── domain/
│   ├── application/
│   ├── infrastructure/
│   └── shared/
├── tests/
├── data/
├── GitPortfolio-Matcher-MVP-Design.md
└── README.md
```

## 开发

```bash
npm run dev
npm run typecheck
npm test
npm run build
```

## 设计说明

当前实现采用模块化单体架构：

- GitHub 和 AI 都通过适配器接入
- 业务逻辑放在 domain / application 层
- SQLite 负责本地、可检查的状态保存
- 摘要和推荐都使用结构化 JSON
- 重试和监控会写入本地

更详细的设计请看 [GitPortfolio-Matcher-MVP-Design.md](GitPortfolio-Matcher-MVP-Design.md)。

## 路线图

- 更丰富的报告模板
- 更多 AI Provider
- 基于真实仓库的回归测试
- 更好的排序权重校准
- 可选 Web 界面

## 安全

- GitHub Token 和 AI Key 只保存在本地
- `config show` 不会明文显示密钥
- 凭证文件不会进入导出报告

## 贡献

提交代码前请先运行：

```bash
npm run typecheck
npm test
npm run build
```
