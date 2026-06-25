import type { GitHubSource, RepositoryStore } from "../../domain/ports.js";
import type { ReadmeRecord, Repository } from "../../domain/types.js";
import { createConcurrencyLimiter } from "../../shared/utils/concurrency.js";
import type { RunMonitor } from "../../infrastructure/monitoring/runMonitor.js";

export async function fetchReadmes(input: {
  source: GitHubSource;
  store: RepositoryStore;
  repositories: Repository[];
  concurrency: number;
  monitor?: RunMonitor;
}): Promise<ReadmeRecord[]> {
  const limit = createConcurrencyLimiter(input.concurrency);
  const records = await Promise.all(
    input.repositories.map((repo) =>
      limit(async () => {
        const readme = await input.source.fetchReadme(repo);
        await input.store.saveReadme(readme);
        input.monitor?.fetchedReadmes(1);
        return readme;
      }),
    ),
  );

  return records;
}
