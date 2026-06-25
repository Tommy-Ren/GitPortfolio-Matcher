import type { GitHubSource, RepositoryStore } from "../../domain/ports.js";
import type { Repository } from "../../domain/types.js";
import type { RunMonitor } from "../../infrastructure/monitoring/runMonitor.js";

export async function fetchRepositories(input: {
  source: GitHubSource;
  store: RepositoryStore;
  user: string;
  includeForks: boolean;
  includeArchived: boolean;
  maxRepositories: number;
  monitor?: RunMonitor;
}): Promise<Repository[]> {
  const repos = await input.source.listRepositories(input.user);
  const filtered = repos
    .filter((repo) => (input.includeForks ? true : !repo.isFork))
    .filter((repo) => (input.includeArchived ? true : !repo.isArchived))
    .slice(0, input.maxRepositories);

  await input.store.upsertRepositories(filtered);
  input.monitor?.fetchedRepositories(filtered.length);
  return filtered;
}
