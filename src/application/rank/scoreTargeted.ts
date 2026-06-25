import type { JobContext, ProjectSummary } from "../../domain/types.js";
import { findKeywordMatches, normalizeText } from "../../shared/utils/text.js";

export function scoreTargeted(
  summary: ProjectSummary,
  context: JobContext,
): { score: number; reasons: string[] } {
  const haystack = normalizeText(
    [
      summary.mainPurpose,
      summary.careerValue,
      summary.projectType.join(" "),
      summary.techStack.join(" "),
      summary.keyFeatures.join(" "),
      summary.technicalHighlights.join(" "),
      summary.bestFitRoles.join(" "),
    ].join(" "),
  );
  const skillMatches = findKeywordMatches(haystack, context.requiredSkills);
  const domainMatches = findKeywordMatches(haystack, context.domainKeywords);
  const reasons: string[] = [];
  let score = 0;

  score += skillMatches.length * 18;
  score += domainMatches.length * 12;
  score += context.roleFocus.some((term) => haystack.includes(normalizeText(term))) ? 10 : 0;
  score += summary.resumeSuitability === "strong" ? 10 : summary.resumeSuitability === "medium" ? 5 : 0;
  score += Math.round(summary.confidenceScore * 10);

  if (skillMatches.length) reasons.push(`Matches skills: ${skillMatches.join(", ")}`);
  if (domainMatches.length) reasons.push(`Matches domain keywords: ${domainMatches.join(", ")}`);
  if (summary.bestFitRoles.length) reasons.push(`Looks relevant for ${summary.bestFitRoles[0]}`);

  return { score: Math.min(100, score), reasons };
}
