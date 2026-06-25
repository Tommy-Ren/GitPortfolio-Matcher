import type { AiProvider, RepositoryStore } from "../../domain/ports.js";
import type { ReadmeRecord, Repository, ProjectSummary } from "../../domain/types.js";
import type { RunMonitor } from "../../infrastructure/monitoring/runMonitor.js";
import { summarizeRepository } from "./summarizeRepository.js";

export async function summarizeBatch(input: {
  provider: AiProvider;
  store: RepositoryStore;
  repositories: Repository[];
  readmes: ReadmeRecord[];
  modelName: string;
  promptVersion?: string;
  monitor?: RunMonitor;
}): Promise<ProjectSummary[]> {
  const readmeByRepoId = new Map(input.readmes.map((readme) => [readme.repositoryId, readme]));
  const summaries: ProjectSummary[] = [];
  for (const repo of input.repositories) {
    const readme = readmeByRepoId.get(repo.id);
    if (!readme) continue;
    summaries.push(
      await summarizeRepository({
        repo,
        readme,
        provider: input.provider,
        store: input.store,
        modelName: input.modelName,
        promptVersion: input.promptVersion,
      }),
    );
    input.monitor?.generatedSummaries(1);
  }
  return summaries;
}
