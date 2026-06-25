import type { FinalReport } from "../../domain/types.js";
import { buildReport } from "./buildReport.js";

function formatLink(label: string, url?: string): string {
  return url ? `[${label}](${url})` : label;
}

function countSuitability(summaries: FinalReport["summaries"]) {
  return summaries.reduce(
    (acc, summary) => {
      acc[summary.resumeSuitability] += 1;
      return acc;
    },
    { strong: 0, medium: 0, weak: 0 },
  );
}

function renderTable(rows: string[][]): string {
  if (!rows.length) return "";
  const widths = rows[0].map((_, index) =>
    Math.max(...rows.map((row) => (row[index] ?? "").length)),
  );
  const formatRow = (row: string[]) =>
    `| ${row.map((cell, index) => cell.padEnd(widths[index], " ")).join(" | ")} |`;
  const header = formatRow(rows[0]);
  const divider = `| ${widths.map((width) => "-".repeat(width)).join(" | ")} |`;
  const body = rows.slice(1).map(formatRow);
  return [header, divider, ...body].join("\n");
}

export function exportMarkdown(report: FinalReport): string {
  const normalized = buildReport(report);
  const lines: string[] = [];
  lines.push(`# GitPortfolio Matcher Report`);
  lines.push(`Generated at: ${normalized.generatedAt}`);
  lines.push("");

  const suitability = countSuitability(normalized.summaries);
  lines.push(`## Overview`);
  lines.push(
    renderTable([
      ["Metric", "Value"],
      ["Repositories", String(normalized.repositories.length || normalized.summaries.length)],
      ["Summaries", String(normalized.summaries.length)],
      ["Recommendations", String(normalized.recommendations.length)],
      ["Strong Resume Projects", String(suitability.strong)],
      ["Medium Resume Projects", String(suitability.medium)],
      ["Weak Resume Projects", String(suitability.weak)],
    ]),
  );
  lines.push("");

  if (normalized.jobContext?.jobDescription) {
    lines.push(`## Job Context`);
    if (normalized.jobContext.jobTitle) lines.push(`- Job Title: ${normalized.jobContext.jobTitle}`);
    if (normalized.jobContext.companyName) lines.push(`- Company: ${normalized.jobContext.companyName}`);
    if (normalized.jobContext.requiredSkills.length) {
      lines.push(`- Required Skills: ${normalized.jobContext.requiredSkills.join(", ")}`);
    }
    if (normalized.jobContext.domainKeywords.length) {
      lines.push(`- Domain Keywords: ${normalized.jobContext.domainKeywords.join(", ")}`);
    }
    lines.push("");
  }

  lines.push(`## Top Projects`);
  lines.push(
    renderTable([
      ["Rank", "Project", "Score", "Stack", "Fit"],
      ...normalized.rankedProjects.slice(0, 5).map((item, index) => [
        String(index + 1),
        formatLink(item.summary.repoName || item.summary.id, item.summary.repoUrl),
        item.score.toFixed(0),
        item.summary.techStack.slice(0, 3).join(", ") || "Unknown",
        item.summary.bestFitRoles.slice(0, 2).join(", ") || "General",
      ]),
    ]),
  );
  lines.push("");

  for (const item of normalized.rankedProjects.slice(0, 5)) {
    lines.push(`### ${item.summary.repoName || item.summary.id}`);
    lines.push(`- Score: ${item.score.toFixed(0)}`);
    lines.push(`- Purpose: ${item.summary.mainPurpose}`);
    lines.push(`- Stack: ${item.summary.techStack.join(", ") || "Unknown"}`);
    if (item.summary.repoUrl) lines.push(`- Repository: ${item.summary.repoUrl}`);
    if (item.summary.weaknesses.length) {
      lines.push(`- Weaknesses: ${item.summary.weaknesses.join("; ")}`);
    }
    lines.push(`- Reasons: ${item.reasons.join("; ") || "N/A"}`);
    lines.push("");
  }

  if (normalized.rankedProjects.length > 3) {
    lines.push(`## Projects to Deprioritize`);
    for (const item of normalized.rankedProjects.slice(-3).reverse()) {
      lines.push(`- ${item.summary.repoName || item.summary.id}: ${item.score.toFixed(0)} (${item.summary.weaknesses[0] || "limited README support"})`);
    }
    lines.push("");
  }

  if (normalized.recommendations.length) {
    lines.push(`## Recommendations`);
    for (const rec of normalized.recommendations.slice(0, 5)) {
      lines.push(`### ${rec.repoName || rec.repositoryId}`);
      lines.push(`- Match Score: ${rec.matchScore.toFixed(0)}`);
      lines.push(`- Why It Matches: ${rec.reason}`);
      lines.push(`- Relevant Skills: ${rec.matchedSkills.join(", ") || "N/A"}`);
      if (rec.repoUrl) lines.push(`- Repository: ${rec.repoUrl}`);
      if (rec.suggestedResumeBullets.length) {
        lines.push(`- Resume Bullet: ${rec.suggestedResumeBullets[0]}`);
      }
      if (rec.suggestedCoverLetterAngle) {
        lines.push(`- Cover Letter Angle: ${rec.suggestedCoverLetterAngle}`);
      }
      lines.push("");
    }

    lines.push(`## Suggested Application Strategy`);
    lines.push(`- Resume focus: lead with the top 2 projects that have the highest match scores.`);
    lines.push(`- Cover letter focus: mention one project that mirrors the company stack or product domain.`);
    lines.push(`- Interview focus: prepare one architecture story and one tradeoff story from the top project.`);
    lines.push("");
  }

  return lines.join("\n");
}
