import { PROMPT_VERSION } from "../shared/constants/promptVersion.js";
import {
  resolveAppDataDir,
  resolveDefaultDbPath,
} from "../shared/utils/paths.js";

export const DEFAULT_CONFIG = {
  aiProvider: "offline" as const,
  aiModel: "gpt-4.1-mini",
  includeForks: false,
  includeArchived: false,
  maxRepositories: 100,
  concurrency: 4,
  outputDir: "data/reports",
  promptVersion: PROMPT_VERSION,
};

export function buildDefaultConfig(baseDir = process.cwd()) {
  return {
    ...DEFAULT_CONFIG,
    dbPath: resolveDefaultDbPath(baseDir),
    dataDir: resolveAppDataDir(baseDir),
  };
}
