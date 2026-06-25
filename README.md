# GitPortfolio Matcher

Local-first AI assistant for GitHub portfolio matching.

English | [中文](README.zh-CN.md)

## What It Does

GitPortfolio Matcher analyzes a GitHub account, reads each repository README, summarizes every project, ranks projects by career value, and recommends which ones to highlight for a specific job application.

It is designed for:

- students and new graduates building resumes
- developers with many GitHub repositories
- job seekers tailoring projects for different roles

## Current Status

This repository is in MVP / beta development.

Supported today:

- public repositories
- authenticated private repositories
- README extraction
- local SQLite cache
- project summarization
- general ranking
- job-description matching
- Markdown / JSON / text export
- GitHub OAuth device flow
- local credential storage

Current AI modes:

- `offline`
- `openai-compatible`

## How It Works

```mermaid
flowchart LR
  A[GitHub API / OAuth] --> B[Repo Sync]
  B --> C[README Cache]
  C --> D[Structured Summary]
  D --> E[Ranking]
  F[Job Description] --> G[Job Context Parser]
  G --> H[Recommendation Engine]
  E --> I[Report Export]
  H --> I
```

## Quick Start

### 1. Install

```bash
npm install
```

### 2. Initialize local storage

```bash
repo-match init
```

### 3. Authenticate with GitHub

OAuth device flow:

```bash
repo-match auth login --client-id <github-oauth-client-id>
```

Or store a personal access token locally:

```bash
repo-match config set githubToken <your-github-token>
```

### 4. Fetch repositories and READMEs

```bash
repo-match fetch --user <github-username>
```

### 5. Summarize repositories

```bash
repo-match summarize --user <github-username>
```

### 6. Match projects to a job description

```bash
repo-match match --user <github-username> --job ./job-description.txt
```

### 7. Export a report

```bash
repo-match export --format markdown --output ./data/reports/recommendation.md
```

## Configuration

Configuration can come from environment variables, a local config file, or `config set`.

Common variables:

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

Secrets are stored locally in `.gitportfolio-matcher/credentials.json` and are redacted in `config show`.

## Commands

| Command | Purpose |
| --- | --- |
| `repo-match init` | Create local folders and database tables |
| `repo-match fetch` | Fetch repositories and READMEs |
| `repo-match summarize` | Generate structured project summaries |
| `repo-match rank` | Rank projects by general career value |
| `repo-match match` | Match projects against a job description |
| `repo-match export` | Export the latest analysis |
| `repo-match inspect` | Inspect local cache and summary counts |
| `repo-match auth login` | Authenticate with GitHub device flow |
| `repo-match auth status` | Show stored credential status |
| `repo-match auth logout` | Remove stored GitHub credentials |
| `repo-match config show` | Display the active config |
| `repo-match config set` | Write a config value |

## Outputs

Default local artifacts:

- `data/db.sqlite`
- `data/reports/latest-report.md`
- `data/reports/latest-report.json`
- `data/reports/latest-report.txt`
- `data/monitoring/<command>-latest.json`

## Project Structure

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
└── README.zh-CN.md
```

## Development

```bash
npm run dev
npm run typecheck
npm test
npm run build
```

## Design Notes

The implementation follows a modular monolith with clear boundaries:

- GitHub and AI are adapter layers
- business logic stays in the domain and application layers
- SQLite keeps state local and inspectable
- structured JSON is used for summaries and recommendations
- retries and monitoring are recorded locally

More detail is in [GitPortfolio-Matcher-MVP-Design.md](GitPortfolio-Matcher-MVP-Design.md).

## Roadmap

- richer report templates
- more AI providers
- stronger regression coverage with real repositories
- improved ranking calibration
- optional web UI

## Security

- GitHub tokens and AI keys are kept local
- secrets are not printed in `config show`
- credential files live outside exported reports

## Contributing

If you want to help, run the checks before sending changes:

```bash
npm run typecheck
npm test
npm run build
```
