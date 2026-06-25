import { createServer } from "node:http";
import { once } from "node:events";
import { describe, expect, it } from "vitest";
import { OpenAICompatibleProvider } from "../src/infrastructure/ai/openaiProvider.js";

function jsonResponse(payload: unknown) {
  return JSON.stringify({
    choices: [{ message: { content: JSON.stringify(payload) } }],
  });
}

describe("OpenAICompatibleProvider", () => {
  it("round-trips structured payloads through an OpenAI-compatible endpoint", async () => {
    const server = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const body = Buffer.concat(chunks).toString("utf8");
      const parsed = body ? JSON.parse(body) : {};
      const content = parsed?.messages?.[1]?.content ?? "";

      if (req.url?.includes("/chat/completions") && content.includes("Repository metadata:")) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          jsonResponse({
            repoName: "demo",
            repoUrl: "https://example.com/demo",
            projectType: ["Front-end application"],
            techStack: ["TypeScript", "React"],
            mainPurpose: "Demo app",
            keyFeatures: ["feature"],
            technicalHighlights: ["React UI"],
            careerValue: "Strong",
            bestFitRoles: ["Front-end Developer"],
            resumeSuitability: "medium",
            coverLetterSuitability: "medium",
            weaknesses: ["Needs more docs"],
            suggestedImprovements: ["Add screenshots"],
            confidenceScore: 0.7,
            isSupportedByReadme: true,
          }),
        );
        return;
      }

      if (req.url?.includes("/chat/completions") && content.includes("Job text:")) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          jsonResponse({
            requiredSkills: ["TypeScript", "React"],
            preferredSkills: ["Node.js"],
            domainKeywords: ["frontend"],
            softSkills: ["communication"],
            roleFocus: ["frontend"],
          }),
        );
        return;
      }

      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        jsonResponse([
          {
            repositoryId: "repo-1",
            repoName: "demo",
            repoUrl: "https://example.com/demo",
            matchScore: 91,
            reason: "Good fit",
            matchedSkills: ["TypeScript"],
            matchedDomains: ["frontend"],
            suggestedResumeBullets: ["Built a demo app"],
            suggestedCoverLetterAngle: "Fits the stack",
            interviewTalkingPoints: ["Discuss architecture"],
          },
        ]),
      );
    });

    server.listen(0);
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No server address");
    const baseURL = `http://127.0.0.1:${address.port}/v1`;

    const provider = new OpenAICompatibleProvider("test-key", baseURL, "test-model");
    const repo = {
      id: "repo-1",
      githubOwner: "octocat",
      name: "demo",
      fullName: "octocat/demo",
      url: "https://example.com/demo",
      description: "Demo app",
      primaryLanguage: "TypeScript",
      topics: ["react"],
      stars: 1,
      forks: 0,
      updatedAtGithub: new Date().toISOString(),
      isFork: false,
      isArchived: false,
      visibility: "public" as const,
      defaultBranch: "main",
      createdAtLocal: new Date().toISOString(),
      updatedAtLocal: new Date().toISOString(),
    };
    const readme = {
      id: "readme-1",
      repositoryId: "repo-1",
      readmePath: "README.md",
      content: "project-relevance demo",
      contentHash: "hash",
      status: "found" as const,
      fetchedAt: new Date().toISOString(),
    };

    const summary = await provider.summarizeProject({
      repo,
      readme,
      modelName: "test-model",
      promptVersion: "1",
    });
    const context = await provider.extractJobContext({
      text: "job-matching frontend role",
      modelName: "test-model",
    });
    const recs = await provider.generateRecommendations({
      projects: [summary],
      context,
      modelName: "test-model",
    });

    expect(summary.repoName).toBe("demo");
    expect(context.requiredSkills).toContain("TypeScript");
    expect(recs).toHaveLength(1);
    expect(recs[0].matchScore).toBe(91);

    server.close();
  });
});
