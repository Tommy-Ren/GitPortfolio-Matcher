# GitPortfolio Matcher - MVP Design Document

Version: 0.1
Date: 2026-06-24

## 1. Goal

GitPortfolio Matcher is a CLI-first AI assistant that helps users analyze GitHub repositories, summarize each project from README content, rank projects by career value, and recommend the best projects to highlight for a specific job application.

The MVP focuses on a practical, local-first workflow:

1. Fetch public repositories from a GitHub username.
2. Fetch and cache README content.
3. Generate structured project summaries with an AI provider.
4. Rank projects by general career value.
5. Match projects against a pasted job description.
6. Export results as Markdown and JSON.

## 2. MVP Scope

### In Scope

- GitHub username input
- Public repository collection
- README extraction
- Local cache and incremental re-analysis
- AI provider abstraction
- Structured project summarization
- General ranking
- Job-context parsing from pasted text
- Targeted project recommendation
- Markdown and JSON export
- Local storage with SQLite

### Out of Scope

- Web dashboard
- GitHub OAuth
- Private repository support
- Multi-user cloud accounts
- PDF / DOCX export
- Automatic resume editing
- Automatic cover letter submission

## 3. Architecture Approach

The MVP should use a modular monolith with hexagonal boundaries.

### Core Principles

- Keep business logic independent from GitHub, AI, and storage vendors.
- Store raw facts, AI summaries, and recommendations separately.
- Treat README content as the primary source of truth.
- Use structured outputs from the LLM, never free-form final reports directly.
- Recompute only when repository metadata, README hash, or prompt version changes.

### High-Level Flow

```text
GitHub Adapter -> Repository Store -> README Cache -> Summary Service
-> Ranking Service -> Job Matching Service -> Export Service
```

## 4. Module Design

### 4.1 CLI Layer

Responsibilities:

- Parse commands and flags
- Load configuration
- Orchestrate application services
- Show progress, errors, and output paths

Suggested commands:

- `repo-match fetch --user <github-username>`
- `repo-match summarize --user <github-username>`
- `repo-match match --user <github-username> --job <file>`
- `repo-match export --format markdown --output <path>`

### 4.2 Domain Layer

Responsibilities:

- Define entities and value objects
- Encapsulate ranking rules
- Model job context and recommendations
- Preserve source-vs-inference separation

### 4.3 Application Layer

Responsibilities:

- Coordinate repository ingestion
- Manage caching and incremental updates
- Execute summarization and ranking pipelines
- Build final reports

### 4.4 Infrastructure Layer

Responsibilities:

- GitHub REST API integration
- AI provider integration
- SQLite persistence
- File-system cache
- Logging and error handling

## 5. Recommended Repository Structure

```text
gitportfolio-matcher/
├── src/
│   ├── cli/
│   │   ├── index.ts
│   │   └── commands/
│   ├── config/
│   │   ├── loadConfig.ts
│   │   └── schema.ts
│   ├── domain/
│   │   ├── entities/
│   │   ├── ports/
│   │   ├── services/
│   │   └── types.ts
│   ├── application/
│   │   ├── ingest/
│   │   ├── summarize/
│   │   ├── rank/
│   │   ├── match/
│   │   └── export/
│   ├── infrastructure/
│   │   ├── github/
│   │   ├── ai/
│   │   ├── persistence/
│   │   └── logger/
│   ├── shared/
│   │   ├── errors/
│   │   ├── utils/
│   │   └── constants/
│   └── index.ts
├── data/
│   ├── db.sqlite
│   ├── raw/
│   ├── cache/
│   └── reports/
├── tests/
└── README.md
```

## 6. Data Model

### 6.1 Repository

```ts
type Repository = {
  id: string;
  githubOwner: string;
  name: string;
  fullName: string;
  url: string;
  description?: string;
  primaryLanguage?: string;
  topics: string[];
  stars?: number;
  forks?: number;
  updatedAtGithub?: string;
  isFork: boolean;
  isArchived: boolean;
  visibility: "public" | "private";
  defaultBranch: string;
  createdAtLocal: string;
  updatedAtLocal: string;
};
```

### 6.2 README Record

```ts
type ReadmeRecord = {
  id: string;
  repositoryId: string;
  readmePath?: string;
  content: string;
  contentHash: string;
  status: "found" | "missing" | "error";
  fetchedAt: string;
  errorMessage?: string;
};
```

### 6.3 Project Summary

```ts
type ProjectSummary = {
  id: string;
  repositoryId: string;
  readmeId: string;
  modelName: string;
  promptVersion: string;
  projectType: string[];
  techStack: string[];
  mainPurpose: string;
  keyFeatures: string[];
  technicalHighlights: string[];
  careerValue: string;
  bestFitRoles: string[];
  resumeSuitability: "strong" | "medium" | "weak";
  coverLetterSuitability: "strong" | "medium" | "weak";
  weaknesses: string[];
  suggestedImprovements: string[];
  confidenceScore: number;
  isSupportedByReadme: boolean;
  createdAt: string;
};
```

### 6.4 Job Context

```ts
type JobContext = {
  id: string;
  companyName?: string;
  jobTitle?: string;
  jobDescription?: string;
  requiredSkills: string[];
  preferredSkills: string[];
  domainKeywords: string[];
  softSkills: string[];
  roleFocus: string[];
  createdAt: string;
};
```

### 6.5 Recommendation

```ts
type ProjectRecommendation = {
  id: string;
  jobContextId: string;
  repositoryId: string;
  matchScore: number;
  reason: string;
  matchedSkills: string[];
  matchedDomains: string[];
  suggestedResumeBullets: string[];
  suggestedCoverLetterAngle: string;
  interviewTalkingPoints: string[];
  createdAt: string;
};
```

## 7. SQLite Schema

### 7.1 `repositories`

- `id` TEXT PRIMARY KEY
- `github_owner` TEXT NOT NULL
- `name` TEXT NOT NULL
- `full_name` TEXT NOT NULL
- `url` TEXT NOT NULL
- `description` TEXT NULL
- `primary_language` TEXT NULL
- `topics_json` TEXT NOT NULL
- `stars` INTEGER NULL
- `forks` INTEGER NULL
- `updated_at_github` TEXT NULL
- `is_fork` INTEGER NOT NULL
- `is_archived` INTEGER NOT NULL
- `visibility` TEXT NOT NULL
- `default_branch` TEXT NOT NULL
- `created_at_local` TEXT NOT NULL
- `updated_at_local` TEXT NOT NULL

Indexes:

- `(github_owner, name)`
- `(updated_at_github)`

### 7.2 `readmes`

- `id` TEXT PRIMARY KEY
- `repository_id` TEXT NOT NULL REFERENCES repositories(id)
- `readme_path` TEXT NULL
- `content` TEXT NOT NULL
- `content_hash` TEXT NOT NULL
- `status` TEXT NOT NULL
- `fetched_at` TEXT NOT NULL
- `error_message` TEXT NULL

Indexes:

- `(repository_id)`
- `(content_hash)`

### 7.3 `project_summaries`

- `id` TEXT PRIMARY KEY
- `repository_id` TEXT NOT NULL REFERENCES repositories(id)
- `readme_id` TEXT NOT NULL REFERENCES readmes(id)
- `model_name` TEXT NOT NULL
- `prompt_version` TEXT NOT NULL
- `summary_json` TEXT NOT NULL
- `confidence_score` REAL NOT NULL
- `is_supported_by_readme` INTEGER NOT NULL
- `created_at` TEXT NOT NULL

Indexes:

- `(repository_id)`
- `(readme_id)`
- `(prompt_version)`

### 7.4 `job_contexts`

- `id` TEXT PRIMARY KEY
- `company_name` TEXT NULL
- `job_title` TEXT NULL
- `job_description` TEXT NULL
- `required_skills_json` TEXT NOT NULL
- `preferred_skills_json` TEXT NOT NULL
- `domain_keywords_json` TEXT NOT NULL
- `soft_skills_json` TEXT NOT NULL
- `role_focus_json` TEXT NOT NULL
- `created_at` TEXT NOT NULL

### 7.5 `recommendations`

- `id` TEXT PRIMARY KEY
- `job_context_id` TEXT NOT NULL REFERENCES job_contexts(id)
- `repository_id` TEXT NOT NULL REFERENCES repositories(id)
- `match_score` REAL NOT NULL
- `reason` TEXT NOT NULL
- `matched_skills_json` TEXT NOT NULL
- `matched_domains_json` TEXT NOT NULL
- `resume_bullets_json` TEXT NOT NULL
- `cover_letter_angle` TEXT NOT NULL
- `talking_points_json` TEXT NOT NULL
- `created_at` TEXT NOT NULL

Indexes:

- `(job_context_id, match_score DESC)`

### 7.6 `analysis_runs`

- `id` TEXT PRIMARY KEY
- `run_type` TEXT NOT NULL
- `status` TEXT NOT NULL
- `repo_count` INTEGER NOT NULL
- `started_at` TEXT NOT NULL
- `finished_at` TEXT NULL
- `error_message` TEXT NULL

## 8. Interface Definitions

### 8.1 GitHub Source Port

```ts
export interface GitHubSource {
  listRepositories(user: string): Promise<Repository[]>;
  fetchReadme(repo: Repository): Promise<ReadmeRecord>;
}
```

### 8.2 AI Provider Port

```ts
export interface AiProvider {
  summarizeProject(input: SummarizeInput): Promise<ProjectSummary>;
  extractJobContext(input: JobContextInput): Promise<JobContext>;
  generateRecommendations(input: RecommendationInput): Promise<ProjectRecommendation[]>;
}
```

### 8.3 Summary Service

```ts
export interface SummaryService {
  summarizeRepository(repo: Repository, readme: ReadmeRecord): Promise<ProjectSummary>;
}
```

### 8.4 Ranking Service

```ts
export interface RankingService {
  rankGeneral(projects: ProjectSummary[]): RankedProject[];
  rankForJob(projects: ProjectSummary[], context: JobContext): RankedProject[];
}
```

### 8.5 Export Service

```ts
export interface ExportService {
  toMarkdown(report: FinalReport): string;
  toJson(report: FinalReport): string;
  toText(report: FinalReport): string;
}
```

### 8.6 Repository Store

```ts
export interface RepositoryStore {
  upsertRepositories(repos: Repository[]): Promise<void>;
  getRepositoriesByOwner(owner: string): Promise<Repository[]>;
  saveReadme(record: ReadmeRecord): Promise<void>;
  getReadmeByRepositoryId(repositoryId: string): Promise<ReadmeRecord | null>;
  saveSummary(summary: ProjectSummary): Promise<void>;
  getLatestSummary(repositoryId: string): Promise<ProjectSummary | null>;
}
```

### 8.7 Job Matching Service

```ts
export interface JobMatchingService {
  parseJobContext(input: string): Promise<JobContext>;
  recommendProjects(
    projects: ProjectSummary[],
    context: JobContext
  ): Promise<ProjectRecommendation[]>;
}
```

## 9. Ranking Strategy

### 9.1 General Ranking

Use deterministic scoring with configurable weights:

- Technical complexity
- Completeness
- Resume value
- Role relevance
- Clarity
- Differentiation
- Practical impact

### 9.2 Targeted Ranking

Use job-context weights:

- Skill match
- Domain match
- Role match
- Keyword match
- Story value
- Interview value

### 9.3 LLM Role

The LLM should:

- classify the project
- summarize the README
- extract job context
- explain why a project matches a role

The LLM should not be the only source of scoring.

## 10. Prompt Contract

### Project Summary Prompt Rules

- Use only README content and repository metadata
- Do not invent features, metrics, or impact
- Separate supported facts from inference
- Return structured JSON

### Job Matching Prompt Rules

- Extract skills and job expectations
- Compare each project summary against the context
- Produce explainable recommendations
- Return structured JSON

## 11. Incremental Update Rules

Re-run summarization only when one of these changes:

- README content hash changes
- repository metadata changes in a relevant way
- prompt version changes
- model name changes

Re-run recommendation only when:

- job context changes
- scoring weights change
- project summaries change

## 12. Error Handling

Handle these cases explicitly:

- missing README
- empty README
- GitHub rate limit
- invalid username
- transient network failure
- AI provider timeout
- AI provider schema failure
- large README truncation

Failure should not stop the full batch when one repository fails.

## 13. MVP Milestones

### Milestone 1

- CLI scaffolding
- GitHub repository fetch
- README fetch
- local persistence

### Milestone 2

- AI adapter
- structured summarization
- summary cache

### Milestone 3

- general ranking
- project classification
- Markdown export

### Milestone 4

- job description parsing
- targeted ranking
- recommendation report

### Milestone 5

- JSON export
- retry and backoff
- tests and documentation polish

## 14. Acceptance Criteria

The MVP is ready when it can:

- analyze at least 50 public repositories
- cache README and summary results locally
- generate structured summaries without obvious hallucination
- rank projects in a plausible career order
- recommend top projects for a pasted job description
- export a readable Markdown report and a JSON file

## 15. Recommended Next Step

Implement the foundation in this order:

1. configuration and CLI skeleton
2. GitHub data ingestion
3. SQLite persistence
4. README hashing and cache invalidation
5. structured AI summarization
6. ranking and recommendation
7. export layer

## 16. Dependency and Tech Selection

### 16.1 Runtime

- `Node.js 22 LTS`
- `TypeScript`

### 16.2 CLI

- `commander` for command parsing
- `clack` for optional interactive prompts and confirmations
- `chalk` for colored terminal output
- `ora` for spinners and progress feedback

### 16.3 GitHub Integration

- `octokit` for GitHub REST API access
- `@octokit/plugin-retry` for resilient API retries
- `@octokit/plugin-throttling` for rate-limit handling

### 16.4 AI Integration

- `openai` official SDK as the first generic-compatible client
- Provider adapter layer for Anthropic, Gemini, and Ollama-compatible endpoints
- `zod` for structured response validation

### 16.5 Persistence and Cache

- `better-sqlite3` for local-first SQLite storage
- Node `fs/promises` for raw cache artifacts and report output
- `crypto` for content hashing

### 16.6 Logging and Reliability

- `pino` for structured logging
- `pino-pretty` for development output
- `p-limit` for bounded concurrency
- Native `fetch` or `undici` for HTTP utilities

### 16.7 Testing

- `vitest` for unit and integration tests
- `execa` for CLI integration tests

### 16.8 Build and Packaging

- `tsup` for TypeScript bundling
- `rimraf` for clean scripts
- `prettier` and `eslint` or `biome` for formatting and linting

### 16.9 Why These Choices

- The stack stays simple enough for a CLI MVP.
- SQLite keeps state local and easy to inspect.
- Octokit and Zod reduce edge-case and schema risk.
- `better-sqlite3` fits the single-user, local-first access pattern.
- The adapter pattern keeps future web and OAuth work isolated.

## 17. CLI Command Design

### 17.1 Command Tree

```text
repo-match
├── init
├── fetch
├── summarize
├── rank
├── match
├── export
├── inspect
└── config
```

### 17.2 Commands

#### `repo-match init`

Purpose: create local config, directories, and database schema.

Example:

```bash
repo-match init
```

#### `repo-match fetch`

Purpose: fetch repository metadata and READMEs.

Examples:

```bash
repo-match fetch --user octocat
repo-match fetch --user octocat --max 100 --include-forks false --include-archived false
```

#### `repo-match summarize`

Purpose: generate or refresh project summaries.

Examples:

```bash
repo-match summarize --user octocat
repo-match summarize --user octocat --model gpt-4.1
```

#### `repo-match rank`

Purpose: rank all projects by general career value.

Example:

```bash
repo-match rank --user octocat
```

#### `repo-match match`

Purpose: parse a job description and produce targeted recommendations.

Examples:

```bash
repo-match match --user octocat --job ./job.txt
repo-match match --user octocat --job "Frontend developer with React and TypeScript"
```

#### `repo-match export`

Purpose: export the latest report.

Examples:

```bash
repo-match export --format markdown --output ./reports/recommendation.md
repo-match export --format json --output ./reports/recommendation.json
```

#### `repo-match inspect`

Purpose: inspect cache state, repository counts, and stale summaries.

Example:

```bash
repo-match inspect --user octocat
```

#### `repo-match config`

Purpose: show or edit local config values.

Examples:

```bash
repo-match config show
repo-match config set ai.provider openai
```

### 17.3 Global Flags

- `--config <path>`
- `--db <path>`
- `--output <path>`
- `--verbose`
- `--quiet`
- `--dry-run`

### 17.4 CLI Behavior Rules

- Commands should be composable, not monolithic.
- Fetch and summarize should be re-runnable without duplicating work.
- Match should accept either a file path or inline text.
- Export should read from cached analysis results instead of recomputing.

## 18. Initial File Skeleton

### 18.1 Source Tree

```text
src/
├── cli/
│   ├── index.ts
│   ├── app.ts
│   └── commands/
│       ├── init.ts
│       ├── fetch.ts
│       ├── summarize.ts
│       ├── rank.ts
│       ├── match.ts
│       ├── export.ts
│       ├── inspect.ts
│       └── config.ts
├── config/
│   ├── loadConfig.ts
│   ├── defaults.ts
│   └── schema.ts
├── domain/
│   ├── entities/
│   │   ├── repository.ts
│   │   ├── readme.ts
│   │   ├── projectSummary.ts
│   │   ├── jobContext.ts
│   │   └── recommendation.ts
│   ├── ports/
│   │   ├── githubSource.ts
│   │   ├── aiProvider.ts
│   │   └── repositoryStore.ts
│   ├── services/
│   │   ├── rankingService.ts
│   │   └── jobMatchingService.ts
│   └── types.ts
├── application/
│   ├── ingest/
│   │   ├── fetchRepositories.ts
│   │   ├── fetchReadmes.ts
│   │   └── syncRepositories.ts
│   ├── summarize/
│   │   ├── summarizeRepository.ts
│   │   ├── summarizeBatch.ts
│   │   └── promptTemplates.ts
│   ├── rank/
│   │   ├── scoreGeneral.ts
│   │   ├── scoreTargeted.ts
│   │   └── rankProjects.ts
│   ├── match/
│   │   ├── parseJobContext.ts
│   │   └── recommendProjects.ts
│   └── export/
│       ├── exportMarkdown.ts
│       ├── exportJson.ts
│       └── buildReport.ts
├── infrastructure/
│   ├── github/
│   │   ├── githubClient.ts
│   │   ├── octokitSource.ts
│   │   └── readmeResolver.ts
│   ├── ai/
│   │   ├── aiClient.ts
│   │   ├── openaiProvider.ts
│   │   ├── anthropicProvider.ts
│   │   ├── geminiProvider.ts
│   │   ├── ollamaProvider.ts
│   │   └── schema.ts
│   ├── persistence/
│   │   ├── sqlite.ts
│   │   ├── migrations/
│   │   ├── repositoryStore.ts
│   │   └── cacheStore.ts
│   └── logger/
│       └── logger.ts
├── shared/
│   ├── errors/
│   │   ├── AppError.ts
│   │   ├── GithubError.ts
│   │   └── AiError.ts
│   ├── utils/
│   │   ├── hash.ts
│   │   ├── json.ts
│   │   ├── paths.ts
│   │   └── concurrency.ts
│   └── constants/
│       ├── promptVersion.ts
│       └── appName.ts
└── index.ts
```

### 18.2 Bootstrap Files

These files should exist first so the project can boot cleanly:

- `src/index.ts`
- `src/cli/index.ts`
- `src/cli/app.ts`
- `src/config/schema.ts`
- `src/config/loadConfig.ts`
- `src/infrastructure/persistence/sqlite.ts`
- `src/infrastructure/github/octokitSource.ts`
- `src/infrastructure/ai/aiClient.ts`
- `src/application/ingest/syncRepositories.ts`
- `src/application/summarize/summarizeBatch.ts`
- `src/application/rank/rankProjects.ts`
- `src/application/match/recommendProjects.ts`
- `src/application/export/buildReport.ts`

## 19. Milestone Completion Targets and Progress

### Milestone 1: GitHub Data Collection

Target completion:

- Fetch repository metadata for one user
- Fetch README content for each repository
- Store raw data in SQLite
- Mark missing or empty READMEs clearly

Progress:

- Status: planned
- Completion: 0%

### Milestone 2: AI Summarization

Target completion:

- Add provider configuration
- Generate structured summaries from README content
- Validate AI output against schema
- Cache summary results by hash and prompt version

Progress:

- Status: planned
- Completion: 0%

### Milestone 3: Project Ranking

Target completion:

- Implement general scoring weights
- Classify project type
- Produce ranked project lists
- Export ranked summaries to Markdown

Progress:

- Status: planned
- Completion: 0%

### Milestone 4: Job Matching

Target completion:

- Parse pasted job descriptions
- Extract skills and role focus
- Score repositories against the job context
- Recommend top projects with reasons

Progress:

- Status: planned
- Completion: 0%

### Milestone 5: Application Output

Target completion:

- Generate resume bullets
- Generate cover letter angles
- Export Markdown and JSON reports
- Support reusable application-specific outputs

Progress:

- Status: planned
- Completion: 0%

### Milestone 6: Polish and Reliability

Target completion:

- Retry and backoff handling
- Better error messages
- CLI polish
- Test coverage for the main pipeline

Progress:

- Status: planned
- Completion: 0%

## 20. Suggested Execution Order

1. Scaffold CLI and configuration
2. Add SQLite schema and migrations
3. Implement GitHub repository and README ingestion
4. Add caching and incremental update checks
5. Implement AI summary adapter and schema validation
6. Add ranking and matching logic
7. Build export layer and end-to-end tests
