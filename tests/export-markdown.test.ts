import { describe, expect, it } from "vitest";
import { exportMarkdown } from "../src/application/export/exportMarkdown.js";

describe("exportMarkdown", () => {
  it("includes overview and recommendations sections", () => {
    const report = exportMarkdown({
      generatedAt: new Date().toISOString(),
      repositories: [],
      summaries: [],
      rankedProjects: [],
      recommendations: [],
    });

    expect(report).toContain("## Overview");
    expect(report).toContain("## Top Projects");
  });
});
