import type {
  AiProvider,
  JobContextInput,
  RecommendationInput,
  SummarizeInput,
} from "../../domain/ports.js";
import type {
  JobContext,
  ProjectRecommendation,
  ProjectSummary,
} from "../../domain/types.js";
import { hashText } from "../../shared/utils/hash.js";
import {
  findKeywordMatches,
  sentenceSnippet,
  tokenizeWords,
  uniqueWords,
} from "../../shared/utils/text.js";

const COMMON_PROJECT_TYPES = [
  { keywords: ["react", "vue", "svelte", "frontend", "front-end"], label: "Front-end application" },
  { keywords: ["api", "backend", "server", "express", "fastify", "nestjs"], label: "Back-end service" },
  { keywords: ["ml", "machine learning", "llm", "ai", "model", "embedding"], label: "AI / machine learning project" },
  { keywords: ["data", "analytics", "pipeline", "etl", "warehouse"], label: "Data science project" },
  { keywords: ["game", "unity", "godot", "phaser"], label: "Game development project" },
  { keywords: ["cli", "tool", "automation", "script"], label: "Developer tool" },
  { keywords: ["mobile", "ios", "android", "react native", "flutter"], label: "Mobile application" },
  { keywords: ["full stack", "full-stack", "frontend", "backend"], label: "Full-stack web application" },
];

function inferProjectTypes(text: string): string[] {
  const matches = COMMON_PROJECT_TYPES.filter((entry) =>
    entry.keywords.some((keyword) => text.toLowerCase().includes(keyword)),
  ).map((entry) => entry.label);
  return matches.length ? uniqueWords(matches) : ["Experimental prototype"];
}

function inferTechStack(repoText: string, readmeText: string): string[] {
  const source = `${repoText}\n${readmeText}`;
  const candidates = [
    "TypeScript",
    "JavaScript",
    "Python",
    "React",
    "Next.js",
    "Node.js",
    "Express",
    "Fastify",
    "NestJS",
    "PostgreSQL",
    "SQLite",
    "MongoDB",
    "Tailwind CSS",
    "Docker",
    "OpenAI",
    "Anthropic",
    "Gemini",
    "Ollama",
    "Redis",
  ];
  return candidates.filter((item) => source.toLowerCase().includes(item.toLowerCase()));
}

function inferRoles(types: string[], stack: string[]): string[] {
  const roles = new Set<string>();
  if (types.some((type) => type.includes("Front-end"))) roles.add("Front-end Developer");
  if (types.some((type) => type.includes("Back-end"))) roles.add("Back-end Developer");
  if (types.some((type) => type.includes("Full-stack"))) roles.add("Full-stack Engineer");
  if (types.some((type) => type.includes("AI"))) roles.add("AI Engineer");
  if (types.some((type) => type.includes("Developer tool"))) roles.add("Platform / Tooling Engineer");
  if (stack.some((tech) => ["React", "Next.js"].includes(tech))) roles.add("Web Developer");
  return [...roles];
}

export class OfflineAiProvider implements AiProvider {
  async summarizeProject({
    repo,
    readme,
    modelName,
    promptVersion,
  }: SummarizeInput): Promise<ProjectSummary> {
    const text = `${repo.name}\n${repo.description ?? ""}\n${readme.content}`;
    const projectType = inferProjectTypes(text);
    const techStack = inferTechStack(text, readme.content);
    const mainPurpose =
      repo.description?.trim() ||
      sentenceSnippet(readme.content.split("\n").find((line) => line.trim()) || readme.content);
    const keyFeatures = findKeywordMatches(readme.content, [
      "authentication",
      "api",
      "dashboard",
      "search",
      "deployment",
      "testing",
      "automation",
      "analytics",
      "real-time",
      "collaboration",
      "responsive",
    ]);
    const technicalHighlights = techStack.length
      ? techStack.map((tech) => `Uses ${tech}`)
      : ["README does not clearly describe the stack"];
    const bestFitRoles = inferRoles(projectType, techStack);
    const confidenceScore =
      readme.status === "found" ? Math.min(1, 0.45 + Math.min(techStack.length, 5) * 0.1) : 0.2;

    return {
      id: hashText(`${repo.id}:${readme.id}:${modelName}:${promptVersion}`),
      repositoryId: repo.id,
      readmeId: readme.id,
      repoName: repo.name,
      repoUrl: repo.url,
      modelName,
      promptVersion,
      projectType,
      techStack,
      mainPurpose,
      keyFeatures: keyFeatures.length ? keyFeatures : ["README mentions the project but offers limited detail"],
      technicalHighlights,
      careerValue:
        techStack.length >= 3
          ? "Strong career signal for technical breadth and implementation depth"
          : "Moderate career signal with limited technical detail available",
      bestFitRoles,
      resumeSuitability: techStack.length >= 2 ? "medium" : "weak",
      coverLetterSuitability: techStack.length >= 2 ? "medium" : "weak",
      weaknesses:
        readme.status !== "found"
          ? ["README missing or unavailable"]
          : ["Could use more implementation details, screenshots, or measurable outcomes"],
      suggestedImprovements: [
        "Add a clearer problem statement",
        "Document the stack and architecture",
        "Include setup instructions and screenshots",
      ],
      confidenceScore,
      isSupportedByReadme: readme.status === "found",
      createdAt: new Date().toISOString(),
    };
  }

  async extractJobContext({ text }: JobContextInput): Promise<JobContext> {
    const words = tokenizeWords(text);
    const commonSkills = [
      "TypeScript",
      "JavaScript",
      "Python",
      "React",
      "Next.js",
      "Node.js",
      "SQL",
      "PostgreSQL",
      "AWS",
      "Docker",
      "Kubernetes",
      "API",
      "REST",
      "GraphQL",
      "CI/CD",
      "Testing",
      "AI",
      "LLM",
    ];
    const requiredSkills = findKeywordMatches(text, commonSkills);
    const domainKeywords = uniqueWords(
      findKeywordMatches(text, [
        "fintech",
        "healthcare",
        "e-commerce",
        "developer tools",
        "platform",
        "ai",
        "data",
        "mobile",
      ]),
    );
    return {
      id: hashText(`job-context:${text}`),
      companyName: undefined,
      jobTitle: undefined,
      jobDescription: text,
      requiredSkills,
      preferredSkills: [],
      domainKeywords,
      softSkills: uniqueWords(
        findKeywordMatches(text, ["communication", "collaboration", "ownership", "leadership", "product thinking"]),
      ),
      roleFocus: uniqueWords(words.slice(0, 20)),
      createdAt: new Date().toISOString(),
    };
  }

  async generateRecommendations({
    projects,
    context,
  }: RecommendationInput): Promise<ProjectRecommendation[]> {
    return projects.map((project) => {
      const haystack = [
        project.projectType.join(" "),
        project.techStack.join(" "),
        project.keyFeatures.join(" "),
        project.technicalHighlights.join(" "),
        project.bestFitRoles.join(" "),
      ].join(" ");
      const matchedSkills = findKeywordMatches(haystack, context.requiredSkills);
      const matchedDomains = findKeywordMatches(haystack, context.domainKeywords);
      const score = Math.min(
        100,
        matchedSkills.length * 18 +
          matchedDomains.length * 10 +
          project.confidenceScore * 20 +
          (project.resumeSuitability === "strong" ? 15 : project.resumeSuitability === "medium" ? 8 : 0),
      );
      return {
        id: hashText(`${context.id}:${project.repositoryId}`),
        jobContextId: context.id,
        repositoryId: project.repositoryId,
        repoName: project.repoName,
        repoUrl: project.repoUrl,
        matchScore: score,
        reason:
          matchedSkills.length || matchedDomains.length
            ? "Project aligns with the role's technology and domain signals."
            : "Project is relevant as supporting evidence but shows weaker direct overlap.",
        matchedSkills,
        matchedDomains,
        suggestedResumeBullets: [
          `Built a project centered on ${project.mainPurpose.toLowerCase()}.`,
        ],
        suggestedCoverLetterAngle: sentenceSnippet(
          `This project shows hands-on experience with ${project.techStack.join(", ") || "relevant technologies"} and demonstrates practical product thinking.`,
          220,
        ),
        interviewTalkingPoints: [
          `Talk about the design decisions behind ${project.mainPurpose}.`,
          `Explain how you used ${project.techStack.join(", ") || "the stack"} in practice.`,
        ],
        createdAt: new Date().toISOString(),
      };
    });
  }
}
