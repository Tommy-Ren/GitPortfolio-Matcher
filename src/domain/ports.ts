import type {
  JobContext,
  ProjectRecommendation,
  ProjectSummary,
  ReadmeRecord,
  RankedProject,
  Repository,
} from "./types.js";

export interface GitHubSource {
  listRepositories(user: string): Promise<Repository[]>;
  fetchReadme(repo: Repository): Promise<ReadmeRecord>;
}

export interface AiProvider {
  summarizeProject(input: SummarizeInput): Promise<ProjectSummary>;
  extractJobContext(input: JobContextInput): Promise<JobContext>;
  generateRecommendations(
    input: RecommendationInput,
  ): Promise<ProjectRecommendation[]>;
}

export interface RepositoryStore {
  upsertRepositories(repos: Repository[]): Promise<void>;
  getRepositoriesByOwner(owner: string): Promise<Repository[]>;
  getRepositoryById(id: string): Promise<Repository | null>;
  saveReadme(record: ReadmeRecord): Promise<void>;
  getReadmeByRepositoryId(repositoryId: string): Promise<ReadmeRecord | null>;
  saveSummary(summary: ProjectSummary): Promise<void>;
  getLatestSummary(repositoryId: string): Promise<ProjectSummary | null>;
  listSummariesByOwner(owner: string): Promise<ProjectSummary[]>;
  saveJobContext(context: JobContext): Promise<void>;
  saveRecommendations(recommendations: ProjectRecommendation[]): Promise<void>;
  getLatestJobContext(): Promise<JobContext | null>;
  getRecommendationsByJobContextId(
    jobContextId: string,
  ): Promise<ProjectRecommendation[]>;
}

export interface SummaryService {
  summarizeRepository(
    repo: Repository,
    readme: ReadmeRecord,
  ): Promise<ProjectSummary>;
}

export interface RankingService {
  rankGeneral(projects: ProjectSummary[]): RankedProject[];
  rankForJob(projects: ProjectSummary[], context: JobContext): RankedProject[];
}

export interface JobMatchingService {
  parseJobContext(input: string): Promise<JobContext>;
  recommendProjects(
    projects: ProjectSummary[],
    context: JobContext,
  ): Promise<ProjectRecommendation[]>;
}

export interface ExportService {
  toMarkdown(report: import("./types.js").FinalReport): string;
  toJson(report: import("./types.js").FinalReport): string;
  toText(report: import("./types.js").FinalReport): string;
}

export type SummarizeInput = {
  repo: Repository;
  readme: ReadmeRecord;
  modelName: string;
  promptVersion: string;
};

export type JobContextInput = {
  text: string;
  modelName: string;
};

export type RecommendationInput = {
  projects: ProjectSummary[];
  context: JobContext;
  modelName: string;
};
