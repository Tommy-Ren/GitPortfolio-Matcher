import { describe, expect, it } from "vitest";
import { OfflineAiProvider } from "../src/infrastructure/ai/offlineProvider.js";

describe("OfflineAiProvider", () => {
  it("summarizes a repository", async () => {
    const provider = new OfflineAiProvider();
    const summary = await provider.summarizeProject({
      repo: {
        id: "repo1",
        githubOwner: "octocat",
        name: "demo",
        fullName: "octocat/demo",
        url: "https://github.com/octocat/demo",
        description: "A React dashboard",
        primaryLanguage: "TypeScript",
        topics: ["react"],
        stars: 1,
        forks: 0,
        updatedAtGithub: new Date().toISOString(),
        isFork: false,
        isArchived: false,
        visibility: "public",
        defaultBranch: "main",
        createdAtLocal: new Date().toISOString(),
        updatedAtLocal: new Date().toISOString(),
      },
      readme: {
        id: "readme1",
        repositoryId: "repo1",
        readmePath: "README.md",
        content: "# Demo\nReact dashboard for managing tasks.",
        contentHash: "hash",
        status: "found",
        fetchedAt: new Date().toISOString(),
      },
      modelName: "offline",
      promptVersion: "1",
    });

    expect(summary.repoName).toBe("demo");
    expect(summary.techStack.length).toBeGreaterThan(0);
  });
});
