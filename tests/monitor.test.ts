import { mkdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RunMonitor } from "../src/infrastructure/monitoring/runMonitor.js";

describe("RunMonitor", () => {
  it("flushes summaries and alerts", async () => {
    const tempDir = path.join(os.tmpdir(), `gpm-monitor-${Date.now()}`);
    await mkdir(tempDir, { recursive: true });
    const monitor = new RunMonitor("fetch");
    monitor.warn("test warning");
    monitor.rateLimitHit();
    await monitor.flush(tempDir, "success");

    const monitoringDir = path.resolve(tempDir, "..", "monitoring");
    const alerts = await readFile(path.resolve(monitoringDir, "alerts-latest.json"), "utf8");
    expect(alerts).toContain("test warning");
  });
});
