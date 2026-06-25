import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { resolveConfigPath, resolveHomeConfigPath } from "../shared/utils/paths.js";
import { configSchema } from "./schema.js";
import { buildDefaultConfig } from "./defaults.js";
import type { AppConfig } from "../domain/types.js";

export function resolveWritableConfigPath(options: {
  baseDir?: string;
  configPath?: string;
} = {}): string {
  if (options.configPath) return path.resolve(options.configPath);
  const baseDir = options.baseDir ?? process.cwd();
  const localPath = resolveConfigPath(baseDir);
  if (existsSync(localPath)) return localPath;
  return localPath;
}

export async function readConfigFile(configPath: string): Promise<Partial<AppConfig>> {
  const raw = await readFile(configPath, "utf8");
  return configSchema.partial().parse(JSON.parse(raw));
}

export async function writeConfigFile(
  config: Partial<AppConfig>,
  options: { baseDir?: string; configPath?: string } = {},
): Promise<string> {
  const targetPath = resolveWritableConfigPath({
    baseDir: options.baseDir ?? process.cwd(),
    configPath: options.configPath,
  });
  const baseDir = options.baseDir ?? path.dirname(targetPath);
  await mkdir(path.dirname(targetPath), { recursive: true });
  const defaults = buildDefaultConfig(baseDir);
  const merged = configSchema.partial().parse({
    ...defaults,
    ...config,
  });
  await writeFile(targetPath, `${JSON.stringify(merged, null, 2)}\n`, "utf8");
  return targetPath;
}

export async function loadConfigFromFiles(options: {
  baseDir?: string;
  configPath?: string;
} = {}) {
  const baseDir = options.baseDir ?? process.cwd();
  const candidates = [
    options.configPath,
    resolveConfigPath(baseDir),
    resolveHomeConfigPath(),
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return {
        path: candidate,
        config: await readConfigFile(candidate),
      };
    }
  }

  return {
    path: resolveConfigPath(baseDir),
    config: {},
  };
}
