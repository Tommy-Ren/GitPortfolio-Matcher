import type { GitHubSource } from "../../domain/ports.js";
import type { ReadmeRecord, Repository } from "../../domain/types.js";
import { hashText } from "../../shared/utils/hash.js";
import { GithubError } from "../../shared/errors/GithubError.js";
import { createGithubClient } from "./githubClient.js";
import { buildMissingReadme, decodeGithubReadmeContent } from "./readmeResolver.js";
import type { RunMonitor } from "../monitoring/runMonitor.js";
import { retryWithBackoff } from "../../shared/utils/retry.js";

type GithubRepoResponse = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  fork: boolean;
  archived: boolean;
  private: boolean;
  default_branch: string;
  owner: { login: string };
};

type GithubReadmeResponse = {
  name: string;
  path: string;
  content: string;
};

function toRepository(repo: GithubRepoResponse): Repository {
  const now = new Date().toISOString();
  return {
    id: hashText(`${repo.owner.login}/${repo.name}`),
    githubOwner: repo.owner.login,
    name: repo.name,
    fullName: repo.full_name,
    url: repo.html_url,
    description: repo.description ?? undefined,
    primaryLanguage: repo.language ?? undefined,
    topics: repo.topics ?? [],
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    updatedAtGithub: repo.updated_at,
    isFork: repo.fork,
    isArchived: repo.archived,
    visibility: repo.private ? "private" : "public",
    defaultBranch: repo.default_branch,
    createdAtLocal: now,
    updatedAtLocal: now,
  };
}

export class OctokitGitHubSource implements GitHubSource {
  private readonly client;
  private readonly token?: string;

  constructor(token?: string, private readonly monitor?: RunMonitor) {
    this.token = token;
    this.client = createGithubClient(token, monitor);
  }

  async listRepositories(user: string): Promise<Repository[]> {
    try {
      const results: GithubRepoResponse[] = [];
      const perPage = 100;
      const useAuthenticatedList = Boolean(this.token);
      for (let page = 1; page < 20; page += 1) {
        const response = useAuthenticatedList
          ? await retryWithBackoff(
              () =>
                this.client.request("GET /user/repos", {
                  per_page: perPage,
                  page,
                  sort: "updated",
                  direction: "desc",
                }),
              {
                onRetry: () => this.monitor?.retry(),
              },
            )
          : await retryWithBackoff(
              () =>
                this.client.request("GET /users/{username}/repos", {
                  username: user,
                  per_page: perPage,
                  page,
                  sort: "updated",
                  direction: "desc",
                }),
              {
                onRetry: () => this.monitor?.retry(),
              },
            );
        const batch = response.data as GithubRepoResponse[];
        results.push(...batch);
        if (batch.length < perPage) break;
      }

      return results
        .map(toRepository)
        .filter((repo) => useAuthenticatedList || repo.visibility === "public")
        .filter((repo) => repo.githubOwner === user || useAuthenticatedList);
    } catch (error) {
      throw new GithubError(`Failed to list repositories for ${user}`, error);
    }
  }

  async fetchReadme(repo: Repository): Promise<ReadmeRecord> {
    try {
      const response = await retryWithBackoff(
        () =>
          this.client.request("GET /repos/{owner}/{repo}/readme", {
            owner: repo.githubOwner,
            repo: repo.name,
            headers: {
              accept: "application/vnd.github+json",
            },
          }),
        {
          onRetry: () => this.monitor?.retry(),
        },
      );

      const data = response.data as GithubReadmeResponse;
      const content = decodeGithubReadmeContent(data.content);
      const now = new Date().toISOString();
      return {
        id: hashText(`${repo.id}:${data.path}:${hashText(content)}`),
        repositoryId: repo.id,
        readmePath: data.path,
        content,
        contentHash: hashText(content),
        status: "found",
        fetchedAt: now,
      };
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        (error as { status?: number }).status === 404
      ) {
        return buildMissingReadme(repo.id);
      }

      const now = new Date().toISOString();
      return {
        id: hashText(`${repo.id}:error:${now}`),
        repositoryId: repo.id,
        content: "README not found",
        contentHash: hashText("README not found"),
        status: "error",
        fetchedAt: now,
        errorMessage:
          error instanceof Error ? error.message : "Unknown GitHub error",
      };
    }
  }
}
