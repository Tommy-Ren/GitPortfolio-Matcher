import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config/loadConfig.js";
import { writeCredentialsFile } from "../src/config/credentials.js";

describe("credentials", () => {
  it("loads token values from credentials storage", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "gpm-creds-"));
    await writeCredentialsFile(
      {
        githubToken: "secret-token",
        aiApiKey: "secret-ai",
        githubAuthType: "pat",
      },
      tempDir,
    );

    const config = await loadConfig({ baseDir: tempDir });
    expect(config.githubToken).toBe("secret-token");
    expect(config.aiApiKey).toBe("secret-ai");
  });
});
