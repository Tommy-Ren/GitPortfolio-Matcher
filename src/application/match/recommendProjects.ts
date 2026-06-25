import type { AiProvider, RepositoryStore } from "../../domain/ports.js";
import type {
  JobContext,
  ProjectRecommendation,
  ProjectSummary,
} from "../../domain/types.js";
import type { RunMonitor } from "../../infrastructure/monitoring/runMonitor.js";

export async function recommendProjects(input: {
  provider: AiProvider;
  store: RepositoryStore;
  projects: ProjectSummary[];
  context: JobContext;
  monitor?: RunMonitor;
}): Promise<ProjectRecommendation[]> {
  const recommendations = await input.provider.generateRecommendations({
    projects: input.projects,
    context: input.context,
    modelName: "recommendation-engine",
  });
  await input.store.saveRecommendations(recommendations);
  await input.store.saveJobContext(input.context);
  input.monitor?.generatedRecommendations(recommendations.length);
  return recommendations.sort((a, b) => b.matchScore - a.matchScore);
}
