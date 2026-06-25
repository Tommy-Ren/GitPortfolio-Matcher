import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type MonitorEvent =
  | { type: "info"; message: string; at: string; meta?: Record<string, unknown> }
  | { type: "warn"; message: string; at: string; meta?: Record<string, unknown> }
  | { type: "error"; message: string; at: string; meta?: Record<string, unknown> };

export type RunSummary = {
  command: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  status: "success" | "failed";
  counters: {
    retries: number;
    rateLimitHits: number;
    repositoriesFetched: number;
    readmesFetched: number;
    summariesGenerated: number;
    recommendationsGenerated: number;
  };
  events: MonitorEvent[];
  alerts: string[];
  errorMessage?: string;
};

export class RunMonitor {
  readonly startedAt = new Date();
  private readonly events: MonitorEvent[] = [];
  private readonly alerts = new Set<string>();
  readonly counters = {
    retries: 0,
    rateLimitHits: 0,
    repositoriesFetched: 0,
    readmesFetched: 0,
    summariesGenerated: 0,
    recommendationsGenerated: 0,
  };

  constructor(private readonly command: string) {}

  info(message: string, meta?: Record<string, unknown>) {
    this.events.push({ type: "info", message, at: new Date().toISOString(), meta });
  }

  warn(message: string, meta?: Record<string, unknown>) {
    this.events.push({ type: "warn", message, at: new Date().toISOString(), meta });
    this.alerts.add(message);
  }

  error(message: string, meta?: Record<string, unknown>) {
    this.events.push({ type: "error", message, at: new Date().toISOString(), meta });
    this.alerts.add(message);
  }

  retry() {
    this.counters.retries += 1;
  }

  rateLimitHit() {
    this.counters.rateLimitHits += 1;
    this.warn("GitHub rate limit encountered");
  }

  fetchedRepositories(count: number) {
    this.counters.repositoriesFetched += count;
  }

  fetchedReadmes(count: number) {
    this.counters.readmesFetched += count;
  }

  generatedSummaries(count: number) {
    this.counters.summariesGenerated += count;
  }

  generatedRecommendations(count: number) {
    this.counters.recommendationsGenerated += count;
  }

  async flush(outputDir: string, status: "success" | "failed", errorMessage?: string) {
    const finishedAt = new Date();
    const payload: RunSummary = {
      command: this.command,
      startedAt: this.startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - this.startedAt.getTime(),
      status,
      counters: this.counters,
      events: this.events,
      alerts: [...this.alerts],
      errorMessage,
    };

    const monitoringDir = path.resolve(outputDir, "..", "monitoring");
    await mkdir(monitoringDir, { recursive: true });
    await writeFile(
      path.resolve(monitoringDir, `${this.command}-latest.json`),
      `${JSON.stringify(payload, null, 2)}\n`,
      "utf8",
    );

    if (payload.alerts.length) {
      const alertsPath = path.resolve(monitoringDir, "alerts-latest.json");
      await writeFile(alertsPath, `${JSON.stringify(payload.alerts, null, 2)}\n`, "utf8");
    }
  }
}
