import type { AiProvider, RepositoryStore } from "../../domain/ports.js";
import type { ProjectSummary, ReadmeRecord, Repository } from "../../domain/types.js";
import { PROMPT_VERSION } from "../../shared/constants/promptVersion.js";

export async function summarizeRepository(input: {
  repo: Repository;
  readme: ReadmeRecord;
  provider: AiProvider;
  store: RepositoryStore;
  modelName: string;
  promptVersion?: string;
}): Promise<ProjectSummary> {
  const promptVersion = input.promptVersion ?? PROMPT_VERSION;
  const existing = await input.store.getLatestSummary(input.repo.id);
  if (
    existing &&
    existing.readmeId === input.readme.id &&
    existing.promptVersion === promptVersion &&
    existing.modelName === input.modelName
  ) {
    return existing;
  }

  const summary = await input.provider.summarizeProject({
    repo: input.repo,
    readme: input.readme,
    modelName: input.modelName,
    promptVersion,
  });
  await input.store.saveSummary(summary);
  return summary;
}
