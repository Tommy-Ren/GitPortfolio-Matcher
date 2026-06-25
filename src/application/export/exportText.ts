import type { FinalReport } from "../../domain/types.js";
import { buildReport } from "./buildReport.js";

export function exportText(report: FinalReport): string {
  const normalized = buildReport(report);
  const top = normalized.rankedProjects[0];
  return [
    `GitPortfolio Matcher Report`,
    `Generated at: ${normalized.generatedAt}`,
    `Projects analyzed: ${normalized.summaries.length}`,
    `Recommendations: ${normalized.recommendations.length}`,
    top ? `Top project: ${top.summary.repoName || top.summary.id} (${top.score.toFixed(0)})` : `Top project: N/A`,
  ].join("\n");
}
