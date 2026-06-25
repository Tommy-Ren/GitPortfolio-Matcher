import OpenAI from "openai";
import type {
  AiProvider,
  JobContextInput,
  RecommendationInput,
  SummarizeInput,
} from "../../domain/ports.js";
import type { JobContext, ProjectRecommendation, ProjectSummary } from "../../domain/types.js";
import { hashText } from "../../shared/utils/hash.js";
import {
  projectSummaryBodySchema,
  jobContextBodySchema,
  recommendationListSchema,
} from "./schema.js";
import { OfflineAiProvider } from "./offlineProvider.js";
import {
  buildJobContextPrompt,
  buildProjectSummaryPrompt,
  buildRecommendationPrompt,
} from "./prompts.js";
import { extractJsonPayload } from "./json.js";

function stripCodeFences(content: string): string {
  return content
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export class OpenAICompatibleProvider implements AiProvider {
  private readonly client: OpenAI;
  private readonly offlineFallback = new OfflineAiProvider();

  constructor(
    apiKey: string,
    baseURL?: string,
    private readonly defaultModel = "gpt-4.1-mini",
  ) {
    this.client = new OpenAI({ apiKey, baseURL });
  }

  async summarizeProject(input: SummarizeInput): Promise<ProjectSummary> {
    try {
      const response = await this.client.chat.completions.create({
        model: input.modelName || this.defaultModel,
        temperature: 0.2,
        messages: [
          { role: "system", content: "Follow the user instructions exactly." },
          { role: "user", content: buildProjectSummaryPrompt({ repo: input.repo, readme: input.readme }) },
        ],
      });
      const content = response.choices[0]?.message?.content ?? "";
      const parsed = projectSummaryBodySchema.parse(
        JSON.parse(extractJsonPayload(stripCodeFences(content))),
      );
      return {
        id: hashText(`${input.repo.id}:${input.readme.id}:${input.modelName}:${input.promptVersion}`),
        repositoryId: input.repo.id,
        readmeId: input.readme.id,
        modelName: input.modelName,
        promptVersion: input.promptVersion,
        ...parsed,
        repoName: input.repo.name,
        repoUrl: input.repo.url,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      return this.offlineFallback.summarizeProject(input);
    }
  }

  async extractJobContext(input: JobContextInput): Promise<JobContext> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.defaultModel,
        temperature: 0.1,
        messages: [
          { role: "system", content: "Follow the user instructions exactly." },
          { role: "user", content: buildJobContextPrompt(input.text) },
        ],
      });
      const content = response.choices[0]?.message?.content ?? "";
      const parsed = jobContextBodySchema.parse(
        JSON.parse(extractJsonPayload(stripCodeFences(content))),
      );
      return {
        id: hashText(`job-context:${input.text}`),
        createdAt: new Date().toISOString(),
        ...parsed,
      };
    } catch {
      return this.offlineFallback.extractJobContext(input);
    }
  }

  async generateRecommendations(
    input: RecommendationInput,
  ): Promise<ProjectRecommendation[]> {
    try {
      const response = await this.client.chat.completions.create({
        model: input.modelName || this.defaultModel,
        temperature: 0.15,
        messages: [
          { role: "system", content: "Follow the user instructions exactly." },
          { role: "user", content: buildRecommendationPrompt({ projects: input.projects, context: input.context }) },
        ],
      });
      const content = response.choices[0]?.message?.content ?? "";
      const data = recommendationListSchema.parse(
        JSON.parse(extractJsonPayload(stripCodeFences(content))),
      );
      return data.map((item) => ({
        id: hashText(`${input.context.id}:${item.repositoryId}`),
        jobContextId: input.context.id,
        repositoryId: item.repositoryId,
        repoName: item.repoName,
        repoUrl: item.repoUrl,
        matchScore: item.matchScore,
        reason: item.reason,
        matchedSkills: item.matchedSkills ?? [],
        matchedDomains: item.matchedDomains ?? [],
        suggestedResumeBullets: item.suggestedResumeBullets ?? [],
        suggestedCoverLetterAngle: item.suggestedCoverLetterAngle ?? "",
        interviewTalkingPoints: item.interviewTalkingPoints ?? [],
        createdAt: new Date().toISOString(),
      }));
    } catch {
      return this.offlineFallback.generateRecommendations(input);
    }
  }
}

export function createAiProvider(config: {
  aiProvider: "offline" | "openai-compatible";
  aiModel: string;
  aiBaseUrl?: string;
  aiApiKey?: string;
}): AiProvider {
  if (config.aiProvider === "openai-compatible" && config.aiApiKey) {
    return new OpenAICompatibleProvider(
      config.aiApiKey,
      config.aiBaseUrl,
      config.aiModel,
    );
  }

  return new OfflineAiProvider();
}
