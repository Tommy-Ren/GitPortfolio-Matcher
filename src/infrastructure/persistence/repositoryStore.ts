import type {
  JobContext,
  ProjectRecommendation,
  ProjectSummary,
  ReadmeRecord,
  Repository,
} from "../../domain/types.js";
import { hashText } from "../../shared/utils/hash.js";
import { safeJsonParse, stringifyJson } from "../../shared/utils/json.js";
import type { RepositoryStore } from "../../domain/ports.js";
import type { SqliteDb } from "./sqlite.js";

type RepoRow = {
  id: string;
  github_owner: string;
  name: string;
  full_name: string;
  url: string;
  description: string | null;
  primary_language: string | null;
  topics_json: string;
  stars: number | null;
  forks: number | null;
  updated_at_github: string | null;
  is_fork: number;
  is_archived: number;
  visibility: "public" | "private";
  default_branch: string;
  created_at_local: string;
  updated_at_local: string;
};

type ReadmeRow = {
  id: string;
  repository_id: string;
  readme_path: string | null;
  content: string;
  content_hash: string;
  status: "found" | "missing" | "error";
  fetched_at: string;
  error_message: string | null;
};

type SummaryRow = {
  id: string;
  repository_id: string;
  readme_id: string;
  model_name: string;
  prompt_version: string;
  summary_json: string;
  confidence_score: number;
  is_supported_by_readme: number;
  created_at: string;
};

type JobContextRow = {
  id: string;
  company_name: string | null;
  job_title: string | null;
  job_description: string | null;
  required_skills_json: string;
  preferred_skills_json: string;
  domain_keywords_json: string;
  soft_skills_json: string;
  role_focus_json: string;
  created_at: string;
};

type RecommendationRow = {
  id: string;
  job_context_id: string;
  repository_id: string;
  repo_name: string | null;
  repo_url: string | null;
  match_score: number;
  reason: string;
  matched_skills_json: string;
  matched_domains_json: string;
  resume_bullets_json: string;
  cover_letter_angle: string;
  talking_points_json: string;
  created_at: string;
};

function nowIso() {
  return new Date().toISOString();
}

function toRepository(row: RepoRow): Repository {
  return {
    id: row.id,
    githubOwner: row.github_owner,
    name: row.name,
    fullName: row.full_name,
    url: row.url,
    description: row.description ?? undefined,
    primaryLanguage: row.primary_language ?? undefined,
    topics: safeJsonParse<string[]>(row.topics_json, []),
    stars: row.stars ?? undefined,
    forks: row.forks ?? undefined,
    updatedAtGithub: row.updated_at_github ?? undefined,
    isFork: Boolean(row.is_fork),
    isArchived: Boolean(row.is_archived),
    visibility: row.visibility,
    defaultBranch: row.default_branch,
    createdAtLocal: row.created_at_local,
    updatedAtLocal: row.updated_at_local,
  };
}

function toReadme(row: ReadmeRow): ReadmeRecord {
  return {
    id: row.id,
    repositoryId: row.repository_id,
    readmePath: row.readme_path ?? undefined,
    content: row.content,
    contentHash: row.content_hash,
    status: row.status,
    fetchedAt: row.fetched_at,
    errorMessage: row.error_message ?? undefined,
  };
}

function toSummary(row: SummaryRow): ProjectSummary {
  const body = safeJsonParse<
    Omit<ProjectSummary, "id" | "repositoryId" | "readmeId" | "modelName" | "promptVersion" | "createdAt">
  >(row.summary_json, {
    repoName: "",
    repoUrl: "",
    projectType: [],
    techStack: [],
    mainPurpose: "",
    keyFeatures: [],
    technicalHighlights: [],
    careerValue: "",
    bestFitRoles: [],
    resumeSuitability: "weak",
    coverLetterSuitability: "weak",
    weaknesses: [],
    suggestedImprovements: [],
    confidenceScore: 0,
    isSupportedByReadme: false,
  });

  return {
    id: row.id,
    repositoryId: row.repository_id,
    readmeId: row.readme_id,
    modelName: row.model_name,
    promptVersion: row.prompt_version,
    ...body,
    createdAt: row.created_at,
  };
}

function toJobContext(row: JobContextRow): JobContext {
  return {
    id: row.id,
    companyName: row.company_name ?? undefined,
    jobTitle: row.job_title ?? undefined,
    jobDescription: row.job_description ?? undefined,
    requiredSkills: safeJsonParse<string[]>(row.required_skills_json, []),
    preferredSkills: safeJsonParse<string[]>(row.preferred_skills_json, []),
    domainKeywords: safeJsonParse<string[]>(row.domain_keywords_json, []),
    softSkills: safeJsonParse<string[]>(row.soft_skills_json, []),
    roleFocus: safeJsonParse<string[]>(row.role_focus_json, []),
    createdAt: row.created_at,
  };
}

function toRecommendation(row: RecommendationRow): ProjectRecommendation {
  return {
    id: row.id,
    jobContextId: row.job_context_id,
    repositoryId: row.repository_id,
    repoName: row.repo_name ?? undefined,
    repoUrl: row.repo_url ?? undefined,
    matchScore: row.match_score,
    reason: row.reason,
    matchedSkills: safeJsonParse<string[]>(row.matched_skills_json, []),
    matchedDomains: safeJsonParse<string[]>(row.matched_domains_json, []),
    suggestedResumeBullets: safeJsonParse<string[]>(
      row.resume_bullets_json,
      [],
    ),
    suggestedCoverLetterAngle: row.cover_letter_angle,
    interviewTalkingPoints: safeJsonParse<string[]>(
      row.talking_points_json,
      [],
    ),
    createdAt: row.created_at,
  };
}

export class SqliteRepositoryStore implements RepositoryStore {
  constructor(private readonly db: SqliteDb) {}

  async upsertRepositories(repos: Repository[]): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO repositories (
        id, github_owner, name, full_name, url, description, primary_language,
        topics_json, stars, forks, updated_at_github, is_fork, is_archived,
        visibility, default_branch, created_at_local, updated_at_local
      ) VALUES (
        @id, @githubOwner, @name, @fullName, @url, @description, @primaryLanguage,
        @topicsJson, @stars, @forks, @updatedAtGithub, @isFork, @isArchived,
        @visibility, @defaultBranch, @createdAtLocal, @updatedAtLocal
      )
      ON CONFLICT(id) DO UPDATE SET
        github_owner=excluded.github_owner,
        name=excluded.name,
        full_name=excluded.full_name,
        url=excluded.url,
        description=excluded.description,
        primary_language=excluded.primary_language,
        topics_json=excluded.topics_json,
        stars=excluded.stars,
        forks=excluded.forks,
        updated_at_github=excluded.updated_at_github,
        is_fork=excluded.is_fork,
        is_archived=excluded.is_archived,
        visibility=excluded.visibility,
        default_branch=excluded.default_branch,
        updated_at_local=excluded.updated_at_local
    `);

    const transaction = this.db.transaction((items: Repository[]) => {
      for (const repo of items) {
        stmt.run({
          id: repo.id,
          githubOwner: repo.githubOwner,
          name: repo.name,
          fullName: repo.fullName,
          url: repo.url,
          description: repo.description ?? null,
          primaryLanguage: repo.primaryLanguage ?? null,
          topicsJson: stringifyJson(repo.topics),
          stars: repo.stars ?? null,
          forks: repo.forks ?? null,
          updatedAtGithub: repo.updatedAtGithub ?? null,
          isFork: repo.isFork ? 1 : 0,
          isArchived: repo.isArchived ? 1 : 0,
          visibility: repo.visibility,
          defaultBranch: repo.defaultBranch,
          createdAtLocal: repo.createdAtLocal,
          updatedAtLocal: repo.updatedAtLocal,
        });
      }
    });

    transaction(repos);
  }

  async getRepositoriesByOwner(owner: string): Promise<Repository[]> {
    const rows = this.db
      .prepare<unknown[], RepoRow>(
        `SELECT * FROM repositories WHERE github_owner = ? ORDER BY updated_at_github DESC, name ASC`,
      )
      .all(owner);
    return rows.map(toRepository);
  }

  async getRepositoryById(id: string): Promise<Repository | null> {
    const row = this.db
      .prepare<unknown[], RepoRow>(`SELECT * FROM repositories WHERE id = ?`)
      .get(id);
    return row ? toRepository(row) : null;
  }

  async saveReadme(record: ReadmeRecord): Promise<void> {
    this.db
      .prepare(
        `
        INSERT INTO readmes (
          id, repository_id, readme_path, content, content_hash, status, fetched_at, error_message
        ) VALUES (
          @id, @repositoryId, @readmePath, @content, @contentHash, @status, @fetchedAt, @errorMessage
        )
        ON CONFLICT(id) DO UPDATE SET
          readme_path=excluded.readme_path,
          content=excluded.content,
          content_hash=excluded.content_hash,
          status=excluded.status,
          fetched_at=excluded.fetched_at,
          error_message=excluded.error_message
      `,
      )
      .run({
        id: record.id,
        repositoryId: record.repositoryId,
        readmePath: record.readmePath ?? null,
        content: record.content,
        contentHash: record.contentHash,
        status: record.status,
        fetchedAt: record.fetchedAt,
        errorMessage: record.errorMessage ?? null,
      });
  }

  async getReadmeByRepositoryId(
    repositoryId: string,
  ): Promise<ReadmeRecord | null> {
    const row = this.db
      .prepare<unknown[], ReadmeRow>(
        `SELECT * FROM readmes WHERE repository_id = ? ORDER BY fetched_at DESC LIMIT 1`,
      )
      .get(repositoryId);
    return row ? toReadme(row) : null;
  }

  async saveSummary(summary: ProjectSummary): Promise<void> {
    this.db
      .prepare(
        `
        INSERT INTO project_summaries (
          id, repository_id, readme_id, model_name, prompt_version, summary_json,
          confidence_score, is_supported_by_readme, created_at
        ) VALUES (
          @id, @repositoryId, @readmeId, @modelName, @promptVersion, @summaryJson,
          @confidenceScore, @isSupportedByReadme, @createdAt
        )
        ON CONFLICT(id) DO UPDATE SET
          summary_json=excluded.summary_json,
          confidence_score=excluded.confidence_score,
          is_supported_by_readme=excluded.is_supported_by_readme,
          created_at=excluded.created_at
      `,
      )
      .run({
        id: summary.id,
        repositoryId: summary.repositoryId,
        readmeId: summary.readmeId,
        modelName: summary.modelName,
        promptVersion: summary.promptVersion,
        summaryJson: stringifyJson({
          projectType: summary.projectType,
          repoName: summary.repoName,
          repoUrl: summary.repoUrl,
          techStack: summary.techStack,
          mainPurpose: summary.mainPurpose,
          keyFeatures: summary.keyFeatures,
          technicalHighlights: summary.technicalHighlights,
          careerValue: summary.careerValue,
          bestFitRoles: summary.bestFitRoles,
          resumeSuitability: summary.resumeSuitability,
          coverLetterSuitability: summary.coverLetterSuitability,
          weaknesses: summary.weaknesses,
          suggestedImprovements: summary.suggestedImprovements,
          confidenceScore: summary.confidenceScore,
          isSupportedByReadme: summary.isSupportedByReadme,
        }),
        confidenceScore: summary.confidenceScore,
        isSupportedByReadme: summary.isSupportedByReadme ? 1 : 0,
        createdAt: summary.createdAt,
      });
  }

  async getLatestSummary(repositoryId: string): Promise<ProjectSummary | null> {
    const row = this.db
      .prepare<unknown[], SummaryRow>(
        `SELECT * FROM project_summaries WHERE repository_id = ? ORDER BY created_at DESC LIMIT 1`,
      )
      .get(repositoryId);
    return row ? toSummary(row) : null;
  }

  async listSummariesByOwner(owner: string): Promise<ProjectSummary[]> {
    const rows = this.db
      .prepare<unknown[], SummaryRow>(
        `
        SELECT ps.*
        FROM project_summaries ps
        INNER JOIN repositories r ON r.id = ps.repository_id
        WHERE r.github_owner = ?
        ORDER BY ps.created_at DESC
      `,
      )
      .all(owner);
    return rows.map(toSummary);
  }

  async saveJobContext(context: JobContext): Promise<void> {
    this.db
      .prepare(
        `
        INSERT INTO job_contexts (
          id, company_name, job_title, job_description, required_skills_json,
          preferred_skills_json, domain_keywords_json, soft_skills_json,
          role_focus_json, created_at
        ) VALUES (
          @id, @companyName, @jobTitle, @jobDescription, @requiredSkillsJson,
          @preferredSkillsJson, @domainKeywordsJson, @softSkillsJson,
          @roleFocusJson, @createdAt
        )
      `,
      )
      .run({
        id: context.id,
        companyName: context.companyName ?? null,
        jobTitle: context.jobTitle ?? null,
        jobDescription: context.jobDescription ?? null,
        requiredSkillsJson: stringifyJson(context.requiredSkills),
        preferredSkillsJson: stringifyJson(context.preferredSkills),
        domainKeywordsJson: stringifyJson(context.domainKeywords),
        softSkillsJson: stringifyJson(context.softSkills),
        roleFocusJson: stringifyJson(context.roleFocus),
        createdAt: context.createdAt,
      });
  }

  async saveRecommendations(
    recommendations: ProjectRecommendation[],
  ): Promise<void> {
    const stmt = this.db.prepare(
      `
        INSERT INTO recommendations (
        id, job_context_id, repository_id, repo_name, repo_url, match_score, reason,
        matched_skills_json, matched_domains_json, resume_bullets_json,
        cover_letter_angle, talking_points_json, created_at
      ) VALUES (
        @id, @jobContextId, @repositoryId, @repoName, @repoUrl, @matchScore, @reason,
        @matchedSkillsJson, @matchedDomainsJson, @resumeBulletsJson,
        @coverLetterAngle, @talkingPointsJson, @createdAt
      )
      ON CONFLICT(id) DO UPDATE SET
        match_score=excluded.match_score,
        reason=excluded.reason,
        matched_skills_json=excluded.matched_skills_json,
        matched_domains_json=excluded.matched_domains_json,
        resume_bullets_json=excluded.resume_bullets_json,
        cover_letter_angle=excluded.cover_letter_angle,
        talking_points_json=excluded.talking_points_json,
        created_at=excluded.created_at
    `,
    );
    const transaction = this.db.transaction((items: ProjectRecommendation[]) => {
      for (const rec of items) {
        stmt.run({
          id: rec.id,
          jobContextId: rec.jobContextId,
          repositoryId: rec.repositoryId,
          repoName: rec.repoName ?? null,
          repoUrl: rec.repoUrl ?? null,
          matchScore: rec.matchScore,
          reason: rec.reason,
          matchedSkillsJson: stringifyJson(rec.matchedSkills),
          matchedDomainsJson: stringifyJson(rec.matchedDomains),
          resumeBulletsJson: stringifyJson(rec.suggestedResumeBullets),
          coverLetterAngle: rec.suggestedCoverLetterAngle,
          talkingPointsJson: stringifyJson(rec.interviewTalkingPoints),
          createdAt: rec.createdAt,
        });
      }
    });

    transaction(recommendations);
  }

  async getLatestJobContext(): Promise<JobContext | null> {
    const row = this.db
      .prepare<unknown[], JobContextRow>(
        `SELECT * FROM job_contexts ORDER BY created_at DESC LIMIT 1`,
      )
      .get();
    return row ? toJobContext(row) : null;
  }

  async getRecommendationsByJobContextId(
    jobContextId: string,
  ): Promise<ProjectRecommendation[]> {
    const rows = this.db
      .prepare<unknown[], RecommendationRow>(
        `SELECT * FROM recommendations WHERE job_context_id = ? ORDER BY match_score DESC`,
      )
      .all(jobContextId);
    return rows.map(toRecommendation);
  }
}

export function createRepositoryId(owner: string, name: string): string {
  return hashText(`${owner}/${name}`);
}
