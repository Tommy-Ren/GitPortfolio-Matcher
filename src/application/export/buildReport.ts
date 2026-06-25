import type { FinalReport } from "../../domain/types.js";

export function buildReport(report: FinalReport): FinalReport {
  return {
    ...report,
    rankedProjects: [...report.rankedProjects].sort((a, b) => b.score - a.score),
    recommendations: [...report.recommendations].sort((a, b) => b.matchScore - a.matchScore),
  };
}
