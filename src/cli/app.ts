import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { existsSync, mkdirSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { APP_NAME, PRODUCT_NAME } from "../shared/constants/appName.js";
import { loadConfig } from "../config/loadConfig.js";
import { openDatabase } from "../infrastructure/persistence/sqlite.js";
import { SqliteRepositoryStore } from "../infrastructure/persistence/repositoryStore.js";
import { OctokitGitHubSource } from "../infrastructure/github/octokitSource.js";
import { createAiProvider } from "../infrastructure/ai/openaiProvider.js";
import { syncRepositories } from "../application/ingest/syncRepositories.js";
import { summarizeBatch } from "../application/summarize/summarizeBatch.js";
import { DefaultRankingService } from "../application/rank/rankProjects.js";
import { parseJobContext } from "../application/match/parseJobContext.js";
import { recommendProjects } from "../application/match/recommendProjects.js";
import { exportMarkdown } from "../application/export/exportMarkdown.js";
import { exportJson } from "../application/export/exportJson.js";
import { exportText } from "../application/export/exportText.js";
import { buildReport } from "../application/export/buildReport.js";
import type { FinalReport } from "../domain/types.js";
import { stringifyJson } from "../shared/utils/json.js";
import { loadConfigFromFiles, writeConfigFile } from "../config/file.js";
import { RunMonitor } from "../infrastructure/monitoring/runMonitor.js";
import {
  deleteCredentialsFile,
  readCredentialsFile,
  writeCredentialsFile,
  redactConfigForDisplay,
} from "../config/credentials.js";
import {
  fetchGithubUserLogin,
  pollGithubAccessToken,
  requestGithubDeviceCode,
} from "../infrastructure/github/oauth.js";

const writableConfigKeys = new Set([
  "githubToken",
  "githubUser",
  "aiApiKey",
  "aiProvider",
  "aiModel",
  "aiBaseUrl",
  "dbPath",
  "dataDir",
  "includeForks",
  "includeArchived",
  "maxRepositories",
  "concurrency",
  "outputDir",
  "promptVersion",
]);

function isSecretKey(key: string): boolean {
  return key === "githubToken" || key === "aiApiKey";
}

async function ensureRuntime(command: string, configPath?: string) {
  const config = await loadConfig({ configPath });
  const effectiveConfig = { ...config };
  if (!effectiveConfig.githubUser && effectiveConfig.githubToken) {
    try {
      effectiveConfig.githubUser = await fetchGithubUserLogin(effectiveConfig.githubToken);
    } catch {
      // Ignore and let commands fall back to explicit --user input.
    }
  }
  mkdirSync(config.dataDir, { recursive: true });
  mkdirSync(config.outputDir, { recursive: true });
  const db = openDatabase(config.dbPath);
  const store = new SqliteRepositoryStore(db);
  const monitor = new RunMonitor(command);
  const source = new OctokitGitHubSource(effectiveConfig.githubToken, monitor);
  const provider = createAiProvider(effectiveConfig);
  return { config: effectiveConfig, db, store, source, provider, monitor };
}

async function runMonitored<T>(
  command: string,
  options: { config?: string },
  handler: (runtime: Awaited<ReturnType<typeof ensureRuntime>>) => Promise<T>,
): Promise<T> {
  const runtime = await ensureRuntime(command, options.config);
  try {
    const result = await handler(runtime);
    await runtime.monitor.flush(runtime.config.outputDir, "success");
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await runtime.monitor.flush(runtime.config.outputDir, "failed", message);
    throw error;
  } finally {
    runtime.db.close();
  }
}

async function readJobInput(jobInput: string): Promise<string> {
  if (existsSync(jobInput)) {
    return readFile(jobInput, "utf8");
  }
  return jobInput;
}

function parseConfigValue(key: string, value: string) {
  if (!writableConfigKeys.has(key)) {
    throw new Error(`Unsupported config key: ${key}`);
  }
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+$/.test(value)) return Number(value);
  if (value.startsWith("[") || value.startsWith("{")) {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  if (key === "aiProvider") {
    if (value !== "offline" && value !== "openai-compatible") {
      throw new Error(`Invalid aiProvider value: ${value}`);
    }
  }
  return value;
}

function getLatestReportPath(outputDir: string, format: "markdown" | "json" | "text") {
  return path.resolve(outputDir, `latest-report.${format === "markdown" ? "md" : format === "json" ? "json" : "txt"}`);
}

export function createApp() {
  const program = new Command();
  program.name(APP_NAME).description(`${PRODUCT_NAME} CLI`).version("0.1.0");

  program
    .command("init")
    .description("Initialize local data directories and database")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("init", options, async (runtime) => {
      console.log(chalk.green(`Initialized ${PRODUCT_NAME} at ${runtime.config.dataDir}`));
      });
    });

  program
    .command("fetch")
    .description("Fetch GitHub repositories and README files")
    .option("--user <username>", "GitHub username")
    .option("--config <path>", "Path to config file")
    .option("--max <count>", "Maximum repositories", (value) => Number(value))
    .action(async (options) => {
      await runMonitored("fetch", options, async (runtime) => {
      const user = options.user ?? runtime.config.githubUser;
      if (!user) throw new Error("GitHub username is required.");

      const spinner = ora(`Fetching repositories for ${user}`).start();
      const result = await syncRepositories({
        source: runtime.source,
        store: runtime.store,
        user,
        includeForks: runtime.config.includeForks,
        includeArchived: runtime.config.includeArchived,
        maxRepositories: options.max ?? runtime.config.maxRepositories,
        concurrency: runtime.config.concurrency,
        monitor: runtime.monitor,
      });
      spinner.succeed(`Fetched ${result.repositories.length} repositories`);
      });
    });

  program
    .command("summarize")
    .description("Fetch repositories and summarize them")
    .option("--user <username>", "GitHub username")
    .option("--config <path>", "Path to config file")
    .option("--model <name>", "AI model name")
    .action(async (options) => {
      await runMonitored("summarize", options, async (runtime) => {
      const user = options.user ?? runtime.config.githubUser;
      if (!user) throw new Error("GitHub username is required.");

      const spinner = ora("Syncing repositories").start();
      const { repositories, readmes } = await syncRepositories({
        source: runtime.source,
        store: runtime.store,
        user,
        includeForks: runtime.config.includeForks,
        includeArchived: runtime.config.includeArchived,
        maxRepositories: runtime.config.maxRepositories,
        concurrency: runtime.config.concurrency,
        monitor: runtime.monitor,
      });
      spinner.text = "Summarizing projects";
      const summaries = await summarizeBatch({
        provider: runtime.provider,
        store: runtime.store,
        repositories,
        readmes,
        modelName: options.model ?? runtime.config.aiModel,
        promptVersion: runtime.config.promptVersion,
        monitor: runtime.monitor,
      });
      spinner.succeed(`Generated ${summaries.length} project summaries`);
      });
    });

  program
    .command("rank")
    .description("Rank projects by general career value")
    .option("--user <username>", "GitHub username")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("rank", options, async (runtime) => {
      const user = options.user ?? runtime.config.githubUser;
      if (!user) throw new Error("GitHub username is required.");
      const repositories = await runtime.store.getRepositoriesByOwner(user);
      const summaries = await runtime.store.listSummariesByOwner(user);
      const rankingService = new DefaultRankingService();
      const rankedProjects = rankingService.rankGeneral(summaries);
      const report: FinalReport = buildReport({
        generatedAt: new Date().toISOString(),
        user,
        repositories,
        summaries,
        rankedProjects,
        recommendations: [],
      });
      console.log(exportMarkdown(report));
      });
    });

  program
    .command("match")
    .description("Match projects against a job description")
    .option("--user <username>", "GitHub username")
    .option("--job <text>", "Job description file path or inline text")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("match", options, async (runtime) => {
      const user = options.user ?? runtime.config.githubUser;
      if (!user) throw new Error("GitHub username is required.");
      if (!options.job) throw new Error("Job description text is required.");

      const jobText = await readJobInput(options.job);
      const spinner = ora("Syncing repositories and summaries").start();
      const { repositories, readmes } = await syncRepositories({
        source: runtime.source,
        store: runtime.store,
        user,
        includeForks: runtime.config.includeForks,
        includeArchived: runtime.config.includeArchived,
        maxRepositories: runtime.config.maxRepositories,
        concurrency: runtime.config.concurrency,
        monitor: runtime.monitor,
      });
      const summaries = await summarizeBatch({
        provider: runtime.provider,
        store: runtime.store,
        repositories,
        readmes,
        modelName: runtime.config.aiModel,
        promptVersion: runtime.config.promptVersion,
        monitor: runtime.monitor,
      });
      const context = await parseJobContext({ text: jobText, provider: runtime.provider });
      const recommendations = await recommendProjects({
        provider: runtime.provider,
        store: runtime.store,
        projects: summaries,
        context,
        monitor: runtime.monitor,
      });
      const rankingService = new DefaultRankingService();
      const rankedProjects = rankingService.rankForJob(summaries, context);
      const report: FinalReport = buildReport({
        generatedAt: new Date().toISOString(),
        user,
        jobContext: context,
        repositories,
        summaries,
        rankedProjects,
        recommendations,
      });
      spinner.succeed("Job matching complete");
      console.log(exportMarkdown(report));
      });
    });

  program
    .command("export")
    .description("Export the latest analysis as markdown, json, or text")
    .option("--user <username>", "GitHub username")
    .option("--job <text>", "Job description file path or inline text")
    .option("--format <format>", "markdown, json, or text", "markdown")
    .option("--output <path>", "Output path")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("export", options, async (runtime) => {
      const user = options.user ?? runtime.config.githubUser;
      if (!user) throw new Error("GitHub username is required.");

      const repositories = await runtime.store.getRepositoriesByOwner(user);
      const summaries = await runtime.store.listSummariesByOwner(user);
      const rankingService = new DefaultRankingService();
      const rankedProjects = rankingService.rankGeneral(summaries);
      const jobContext = options.job ? await parseJobContext({ text: await readJobInput(options.job), provider: runtime.provider }) : undefined;
      const recommendations = jobContext
        ? await recommendProjects({
            provider: runtime.provider,
            store: runtime.store,
            projects: summaries,
            context: jobContext,
            monitor: runtime.monitor,
          })
        : [];
      const report: FinalReport = buildReport({
        generatedAt: new Date().toISOString(),
        user,
        jobContext,
        repositories,
        summaries,
        rankedProjects,
        recommendations,
      });

      const format = options.format as "markdown" | "json" | "text";
      const output =
        format === "json"
          ? exportJson(report)
          : format === "text"
            ? exportText(report)
            : exportMarkdown(report);

      const outputPath = options.output ?? getLatestReportPath(runtime.config.outputDir, format);
      mkdirSync(path.dirname(outputPath), { recursive: true });
      await writeFile(outputPath, output, "utf8");
      console.log(chalk.green(`Wrote ${outputPath}`));
      });
    });

  program
    .command("inspect")
    .description("Inspect local cache and database state")
    .option("--user <username>", "GitHub username")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("inspect", options, async (runtime) => {
      const user = options.user ?? runtime.config.githubUser;
      if (!user) throw new Error("GitHub username is required.");
      const repositories = await runtime.store.getRepositoriesByOwner(user);
      const summaries = await runtime.store.listSummariesByOwner(user);
      const latestJob = await runtime.store.getLatestJobContext();
      console.log(
        stringifyJson({
          repositories: repositories.length,
          summaries: summaries.length,
          latestJobContextId: latestJob?.id ?? null,
        }),
      );
      });
    });

  const authCommand = program
    .command("auth")
    .description("Authenticate with GitHub and manage stored credentials");

  authCommand
    .command("login")
    .description("Start GitHub device authorization and store the token locally")
    .option("--client-id <id>", "GitHub OAuth app client id")
    .option("--scope <scope>", "OAuth scopes", "repo read:org read:user")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("auth-login", options, async () => {
      const { path: configPath, config } = await loadConfigFromFiles({ configPath: options.config });
      const baseDir = options.config
        ? path.dirname(path.resolve(options.config))
        : path.dirname(configPath);
      const existingCredentials = await readCredentialsFile(baseDir);
      const clientId =
        options.clientId ??
        existingCredentials.githubClientId ??
        process.env.GITHUB_CLIENT_ID;
      if (!clientId) {
        throw new Error("GitHub OAuth client id is required for device login.");
      }

      const scopes = String(options.scope)
        .split(/[,\s]+/)
        .map((scope: string) => scope.trim())
        .filter(Boolean);
      const device = await requestGithubDeviceCode({ clientId, scopes });
      console.log(`Open ${device.verification_uri} and enter code: ${device.user_code}`);
      if (device.verification_uri_complete) {
        console.log(`Direct link: ${device.verification_uri_complete}`);
      }
      const token = await pollGithubAccessToken({
        clientId,
        deviceCode: device.device_code,
        interval: device.interval ?? 5,
        expiresIn: device.expires_in,
      });
      const login = await fetchGithubUserLogin(token);
      await writeCredentialsFile(
        {
          ...existingCredentials,
          githubToken: token,
          githubClientId: clientId,
          githubAuthType: "oauth-device",
          githubAccessScope: scopes.join(" "),
        },
        baseDir,
      );
      await writeConfigFile(
        {
          ...config,
          githubUser: login,
        },
        { configPath },
      );
      console.log(chalk.green(`Authenticated as ${login}`));
      });
    });

  authCommand
    .command("status")
    .description("Show stored GitHub credential status")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("auth-status", options, async () => {
      const { path: configPath } = await loadConfigFromFiles({ configPath: options.config });
      const baseDir = options.config
        ? path.dirname(path.resolve(options.config))
        : path.dirname(configPath);
      const credentials = await readCredentialsFile(baseDir);
      console.log(
        stringifyJson(
          redactConfigForDisplay({
            hasGithubToken: Boolean(credentials.githubToken),
            hasAiApiKey: Boolean(credentials.aiApiKey),
            githubAuthType: credentials.githubAuthType ?? null,
            githubAccessScope: credentials.githubAccessScope ?? null,
            githubClientId: credentials.githubClientId ?? null,
          }),
        ),
      );
      });
    });

  authCommand
    .command("logout")
    .description("Remove stored GitHub credentials")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      await runMonitored("auth-logout", options, async () => {
      const { path: configPath } = await loadConfigFromFiles({ configPath: options.config });
      const baseDir = options.config
        ? path.dirname(path.resolve(options.config))
        : path.dirname(configPath);
      await deleteCredentialsFile(baseDir);
      console.log(chalk.green("Removed stored credentials"));
      });
    });

  const configCommand = program
    .command("config")
    .description("View or update local config");

  configCommand
    .command("show")
    .option("--config <path>", "Path to config file")
    .action(async (options) => {
      const config = await loadConfig({ configPath: options.config });
      console.log(stringifyJson(redactConfigForDisplay(config)));
    });

  configCommand
    .command("set")
    .description("Write a config value to disk")
    .argument("<key>", "Config key")
    .argument("<value>", "Config value")
    .option("--config <path>", "Path to config file")
    .action(async (key, value, options) => {
      const parsedValue = parseConfigValue(key, value);
      const existing = await loadConfigFromFiles({ configPath: options.config });
      const { path: configPath } = existing;
      const baseDir = options.config
        ? path.dirname(path.resolve(options.config))
        : path.dirname(configPath);
      if (isSecretKey(key)) {
        const currentCredentials = await readCredentialsFile(baseDir);
        await writeCredentialsFile(
          {
            ...currentCredentials,
            [key]: parsedValue,
          },
          baseDir,
        );
        const sanitizedConfig = { ...existing.config };
        delete sanitizedConfig[key as keyof typeof sanitizedConfig];
        await writeConfigFile(sanitizedConfig, {
          configPath: options.config ?? configPath,
        });
        console.log(chalk.green(`Updated ${key} in ${path.resolve(baseDir, ".gitportfolio-matcher", "credentials.json")}`));
        return;
      }
      const nextConfig = {
        ...existing.config,
        [key]: parsedValue,
      };
      const targetPath = await writeConfigFile(nextConfig, {
        configPath: options.config ?? configPath,
      });
      console.log(chalk.green(`Updated ${key} in ${targetPath}`));
    });

  return program;
}
