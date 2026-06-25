import type { JobContext, ProjectSummary, ReadmeRecord, Repository } from "../../domain/types.js";

const SHARED_CONSTRAINTS = [
  "Use only the provided repository metadata, README content, or job text.",
  "Do not invent technologies, metrics, deployment details, screenshots, tests, or outcomes.",
  "If information is missing or unclear, say so indirectly through weaker confidence or empty lists.",
  "Return valid JSON only and match the required schema exactly.",
  "Prefer conservative, evidence-based language over promotional language.",
].join("\n");

export function buildProjectSummaryPrompt(input: {
  repo: Repository;
  readme: ReadmeRecord;
}): string {
  return [
    "You are analyzing a GitHub project for career relevance.",
    "Constraints:",
    SHARED_CONSTRAINTS,
    "- If the README is missing, set isSupportedByReadme to false and keep the summary conservative.",
    "- Use repoName and repoUrl exactly as provided.",
    "- Keep confidenceScore between 0 and 1.",
    "- Prefer short arrays with only directly supported facts.",
    "",
    "Required JSON shape:",
    "{",
    '  "repoName": string,',
    '  "repoUrl": string,',
    '  "projectType": string[],',
    '  "techStack": string[],',
    '  "mainPurpose": string,',
    '  "keyFeatures": string[],',
    '  "technicalHighlights": string[],',
    '  "careerValue": string,',
    '  "bestFitRoles": string[],',
    '  "resumeSuitability": "strong" | "medium" | "weak",',
    '  "coverLetterSuitability": "strong" | "medium" | "weak",',
    '  "weaknesses": string[],',
    '  "suggestedImprovements": string[],',
    '  "confidenceScore": number,',
    '  "isSupportedByReadme": boolean',
    "}",
    "",
    "Repository metadata:",
    JSON.stringify(input.repo, null, 2),
    "",
    "README content:",
    input.readme.content,
  ].join("\n");
}

export function buildJobContextPrompt(text: string): string {
  return [
    "You are extracting job context for project matching.",
    "Constraints:",
    SHARED_CONSTRAINTS,
    "- Preserve explicit skill requirements and role expectations.",
    "- Do not add companies, skills, or keywords not present in the text.",
    "- Prefer skill and domain phrases that appear verbatim in the source text.",
    "",
    "Required JSON shape:",
    "{",
    '  "companyName"?: string,',
    '  "jobTitle"?: string,',
    '  "jobDescription"?: string,',
    '  "requiredSkills": string[],',
    '  "preferredSkills": string[],',
    '  "domainKeywords": string[],',
    '  "softSkills": string[],',
    '  "roleFocus": string[]',
    "}",
    "",
    "Job text:",
    text,
  ].join("\n");
}

export function buildRecommendationPrompt(input: {
  projects: ProjectSummary[];
  context: JobContext;
}): string {
  return [
    "You are recommending GitHub projects for a job application.",
    "Constraints:",
    SHARED_CONSTRAINTS,
    "- Use only the project summaries and job context below.",
    "- Do not invent accomplishments or unsupported claims.",
    "- Prefer the top 3 to 5 most relevant projects.",
    "- Keep reason, bullets, and talking points concise and role-specific.",
    "",
    "Job context:",
    JSON.stringify(input.context, null, 2),
    "",
    "Project summaries:",
    JSON.stringify(input.projects, null, 2),
  ].join("\n");
}
