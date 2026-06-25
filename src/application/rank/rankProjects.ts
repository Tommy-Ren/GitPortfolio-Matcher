import type { JobContext, ProjectSummary, RankedProject } from "../../domain/types.js";
import type { RankingService } from "../../domain/ports.js";
import { scoreGeneral } from "./scoreGeneral.js";
import { scoreTargeted } from "./scoreTargeted.js";

export class DefaultRankingService implements RankingService {
  rankGeneral(projects: ProjectSummary[]): RankedProject[] {
    return projects
      .map((summary) => ({
        summary,
        ...scoreGeneral(summary),
      }))
      .sort((a, b) => b.score - a.score)
      .map((item) => ({
        repository: undefined,
        summary: item.summary,
        score: item.score,
        reasons: item.reasons,
      }));
  }

  rankForJob(projects: ProjectSummary[], context: JobContext): RankedProject[] {
    return projects
      .map((summary) => ({
        summary,
        ...scoreTargeted(summary, context),
      }))
      .sort((a, b) => b.score - a.score)
      .map((item) => ({
        repository: undefined,
        summary: item.summary,
        score: item.score,
        reasons: item.reasons,
      }));
  }
}
