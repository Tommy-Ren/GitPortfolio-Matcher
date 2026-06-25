import path from "node:path";
import { configSchema } from "./schema.js";
import { buildDefaultConfig } from "./defaults.js";
import { loadConfigFromFiles } from "./file.js";
import { readCredentialsFile } from "./credentials.js";

export async function loadConfig(options: {
  baseDir?: string;
  configPath?: string;
} = {}) {
  const fallbackBaseDir = options.baseDir ?? (options.configPath ? path.dirname(path.resolve(options.configPath)) : process.cwd());
  const { config: fileConfig } = await loadConfigFromFiles(options);
  const credentials = await readCredentialsFile(fallbackBaseDir);
  const filePath = options.configPath
    ? path.resolve(options.configPath)
    : undefined;
  const baseDir = options.baseDir ?? (filePath ? path.dirname(filePath) : fallbackBaseDir);
  const defaultConfig = buildDefaultConfig(baseDir);

  const merged = configSchema.parse({
    ...defaultConfig,
    ...fileConfig,
    ...credentials,
    githubToken: process.env.GITHUB_TOKEN ?? credentials.githubToken ?? fileConfig.githubToken,
    githubUser: process.env.GITHUB_USER ?? fileConfig.githubUser,
    aiApiKey: process.env.AI_API_KEY ?? credentials.aiApiKey ?? fileConfig.aiApiKey,
    aiProvider:
      (process.env.AI_PROVIDER as "offline" | "openai-compatible" | undefined) ??
      (fileConfig.aiProvider as "offline" | "openai-compatible" | undefined) ??
      defaultConfig.aiProvider,
    aiModel: process.env.AI_MODEL ?? fileConfig.aiModel ?? defaultConfig.aiModel,
    aiBaseUrl: process.env.AI_BASE_URL ?? fileConfig.aiBaseUrl,
    dbPath: process.env.GPM_DB_PATH ?? fileConfig.dbPath ?? defaultConfig.dbPath,
    dataDir: process.env.GPM_DATA_DIR ?? fileConfig.dataDir ?? defaultConfig.dataDir,
    includeForks:
      process.env.GPM_INCLUDE_FORKS === "true" ||
      fileConfig.includeForks === true ||
      defaultConfig.includeForks,
    includeArchived:
      process.env.GPM_INCLUDE_ARCHIVED === "true" ||
      fileConfig.includeArchived === true ||
      defaultConfig.includeArchived,
    maxRepositories: Number(process.env.GPM_MAX_REPOS ?? fileConfig.maxRepositories ?? defaultConfig.maxRepositories),
    concurrency: Number(process.env.GPM_CONCURRENCY ?? fileConfig.concurrency ?? defaultConfig.concurrency),
    outputDir:
      process.env.GPM_OUTPUT_DIR ?? fileConfig.outputDir ?? defaultConfig.outputDir,
    promptVersion: fileConfig.promptVersion ?? defaultConfig.promptVersion,
  });

  return {
    ...merged,
    dataDir: path.resolve(baseDir, merged.dataDir),
    dbPath: path.resolve(baseDir, merged.dbPath),
    outputDir: path.resolve(baseDir, merged.outputDir),
  };
}
