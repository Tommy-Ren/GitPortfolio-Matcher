import type { ProjectSummary } from "../../domain/types.js";

export function scoreGeneral(summary: ProjectSummary): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  score += Math.min(summary.techStack.length * 8, 24);
  score += Math.min(summary.projectType.length * 4, 12);
  score += summary.resumeSuitability === "strong" ? 20 : summary.resumeSuitability === "medium" ? 12 : 4;
  score += summary.isSupportedByReadme ? 10 : 0;
  score += Math.round(summary.confidenceScore * 15);

  if (summary.techStack.length >= 3) reasons.push("Has a visible stack and implementation depth");
  if (summary.projectType.length > 0) reasons.push(`Looks like ${summary.projectType[0].toLowerCase()}`);
  if (summary.isSupportedByReadme) reasons.push("README is present and supports the summary");
  if (!summary.weaknesses.length) reasons.push("Few obvious weaknesses from README");

  return { score: Math.min(100, score), reasons };
}
