import { describe, expect, it } from "vitest";
import { scoreGeneral } from "../src/application/rank/scoreGeneral.js";

describe("scoreGeneral", () => {
  it("scores fuller summaries higher", () => {
    const strong = scoreGeneral({
      id: "1",
      repositoryId: "r1",
      readmeId: "readme1",
      repoName: "Demo",
      repoUrl: "https://example.com",
      modelName: "offline",
      promptVersion: "1",
      projectType: ["Full-stack web application"],
      techStack: ["TypeScript", "React", "Node.js"],
      mainPurpose: "demo",
      keyFeatures: ["feature"],
      technicalHighlights: ["highlight"],
      careerValue: "good",
      bestFitRoles: ["Full-stack Engineer"],
      resumeSuitability: "strong",
      coverLetterSuitability: "medium",
      weaknesses: [],
      suggestedImprovements: [],
      confidenceScore: 0.8,
      isSupportedByReadme: true,
      createdAt: new Date().toISOString(),
    });

    const weak = scoreGeneral({
      id: "2",
      repositoryId: "r2",
      readmeId: "readme2",
      repoName: "Demo",
      repoUrl: "https://example.com",
      modelName: "offline",
      promptVersion: "1",
      projectType: ["Experimental prototype"],
      techStack: [],
      mainPurpose: "demo",
      keyFeatures: [],
      technicalHighlights: [],
      careerValue: "low",
      bestFitRoles: [],
      resumeSuitability: "weak",
      coverLetterSuitability: "weak",
      weaknesses: ["missing README"],
      suggestedImprovements: [],
      confidenceScore: 0.1,
      isSupportedByReadme: false,
      createdAt: new Date().toISOString(),
    });

    expect(strong.score).toBeGreaterThan(weak.score);
  });
});
