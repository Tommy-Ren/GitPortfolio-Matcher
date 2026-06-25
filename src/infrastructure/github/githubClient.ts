import { Octokit } from "@octokit/core";
import { retry } from "@octokit/plugin-retry";
import { throttling } from "@octokit/plugin-throttling";
import type { RunMonitor } from "../monitoring/runMonitor.js";

const EnhancedOctokit = Octokit.plugin(retry, throttling);

export function createGithubClient(token?: string, monitor?: RunMonitor) {
  return new EnhancedOctokit({
    auth: token,
    userAgent: "gitportfolio-matcher/0.1.0",
    throttle: {
      onRateLimit: (retryAfter, options) => {
        console.warn(
          `GitHub rate limit hit for ${options.method} ${options.url}. Retrying after ${retryAfter}s.`,
        );
        monitor?.rateLimitHit();
        return true;
      },
      onSecondaryRateLimit: () => {
        monitor?.warn("GitHub secondary rate limit encountered");
        return true;
      },
    },
    retry: {
      doNotRetry: ["429"],
    },
  });
}
