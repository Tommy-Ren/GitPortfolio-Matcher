export type RepositoryVisibility = "public" | "private";

export type ReadmeStatus = "found" | "missing" | "error";

export type ResumeSuitability = "strong" | "medium" | "weak";

export type ProjectSummaryBody = {
  repoName: string;
  repoUrl: string;
  projectType: string[];
  techStack: string[];
  mainPurpose: string;
  keyFeatures: string[];
  technicalHighlights: string[];
  careerValue: string;
  bestFitRoles: string[];
  resumeSuitability: ResumeSuitability;
  coverLetterSuitability: ResumeSuitability;
  weaknesses: string[];
  suggestedImprovements: string[];
  confidenceScore: number;
  isSupportedByReadme: boolean;
};

export type Repository = {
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
  visibility: RepositoryVisibility;
  defaultBranch: string;
  createdAtLocal: string;
  updatedAtLocal: string;
};

export type ReadmeRecord = {
  id: string;
  repositoryId: string;
  readmePath?: string;
  content: string;
  contentHash: string;
  status: ReadmeStatus;
  fetchedAt: string;
  errorMessage?: string;
};

export type ProjectSummary = {
  id: string;
  repositoryId: string;
  readmeId: string;
  repoName: string;
  repoUrl: string;
  modelName: string;
  promptVersion: string;
  projectType: string[];
  techStack: string[];
  mainPurpose: string;
  keyFeatures: string[];
  technicalHighlights: string[];
  careerValue: string;
  bestFitRoles: string[];
  resumeSuitability: ResumeSuitability;
  coverLetterSuitability: ResumeSuitability;
  weaknesses: string[];
  suggestedImprovements: string[];
  confidenceScore: number;
  isSupportedByReadme: boolean;
  createdAt: string;
};

export type JobContext = {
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

export type ProjectRecommendation = {
  id: string;
  jobContextId: string;
  repositoryId: string;
  repoName?: string;
  repoUrl?: string;
  matchScore: number;
  reason: string;
  matchedSkills: string[];
  matchedDomains: string[];
  suggestedResumeBullets: string[];
  suggestedCoverLetterAngle: string;
  interviewTalkingPoints: string[];
  createdAt: string;
};

export type RankedProject = {
  repository?: Repository;
  summary: ProjectSummary;
  score: number;
  reasons: string[];
};

export type FinalReport = {
  generatedAt: string;
  user?: string;
  jobContext?: JobContext;
  repositories: Repository[];
  summaries: ProjectSummary[];
  rankedProjects: RankedProject[];
  recommendations: ProjectRecommendation[];
};

export type AppConfig = {
  githubToken?: string;
  githubUser?: string;
  aiApiKey?: string;
  aiProvider: "offline" | "openai-compatible";
  aiModel: string;
  aiBaseUrl?: string;
  dbPath: string;
  dataDir: string;
  includeForks: boolean;
  includeArchived: boolean;
  maxRepositories: number;
  concurrency: number;
  outputDir: string;
  promptVersion: string;
};

export type RepositoryInput = Omit<
  Repository,
  "id" | "createdAtLocal" | "updatedAtLocal"
> & {
  id?: string;
};
