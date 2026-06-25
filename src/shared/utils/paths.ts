import path from "node:path";
import os from "node:os";

export function resolveAppDataDir(baseDir = process.cwd()): string {
  return path.resolve(baseDir, "data");
}

export function resolveConfigPath(baseDir = process.cwd()): string {
  return path.resolve(baseDir, "gitportfolio-matcher.config.json");
}

export function resolveDefaultDbPath(baseDir = process.cwd()): string {
  return path.resolve(resolveAppDataDir(baseDir), "db.sqlite");
}

export function resolveHomeConfigPath(): string {
  return path.join(os.homedir(), ".gitportfolio-matcher", "config.json");
}
