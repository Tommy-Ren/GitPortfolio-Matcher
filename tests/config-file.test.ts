import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeConfigFile, loadConfigFromFiles } from "../src/config/file.js";

describe("config file", () => {
  it("writes and reads config values", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "gpm-config-"));
    const target = await writeConfigFile(
      {
        githubUser: "octocat",
        aiProvider: "offline",
      },
      { baseDir: tempDir },
    );

    const content = await readFile(target, "utf8");
    expect(content).toContain("octocat");

    const loaded = await loadConfigFromFiles({ baseDir: tempDir });
    expect(loaded.config.githubUser).toBe("octocat");
  });
});
