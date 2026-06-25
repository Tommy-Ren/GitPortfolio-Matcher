import type { GitHubSource, RepositoryStore } from "../../domain/ports.js";
import type { RunMonitor } from "../../infrastructure/monitoring/runMonitor.js";
import { fetchRepositories } from "./fetchRepositories.js";
import { fetchReadmes } from "./fetchReadmes.js";

export async function syncRepositories(input: {
  source: GitHubSource;
  store: RepositoryStore;
  user: string;
  includeForks: boolean;
  includeArchived: boolean;
  maxRepositories: number;
  concurrency: number;
  monitor?: RunMonitor;
}) {
  const repositories = await fetchRepositories(input);
  const readmes = await fetchReadmes({
    source: input.source,
    store: input.store,
    repositories,
    concurrency: input.concurrency,
    monitor: input.monitor,
  });

  return { repositories, readmes };
}
