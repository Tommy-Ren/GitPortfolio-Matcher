import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../domain/types.js";
import { z } from "zod";

export type AppCredentials = Pick<
  AppConfig,
  "githubToken" | "aiApiKey"
> & {
  githubClientId?: string;
  githubClientSecret?: string;
  githubAuthType?: "oauth-device" | "pat";
  githubAccessScope?: string;
};

export function resolveCredentialsPath(baseDir = process.cwd()): string {
  return path.resolve(baseDir, ".gitportfolio-matcher", "credentials.json");
}

export async function readCredentialsFile(
  baseDir = process.cwd(),
): Promise<Partial<AppCredentials>> {
  const target = resolveCredentialsPath(baseDir);
  if (!existsSync(target)) return {};
  const raw = await readFile(target, "utf8");
  const schema = z.object({
    githubToken: z.string().optional(),
    aiApiKey: z.string().optional(),
    githubClientId: z.string().optional(),
    githubClientSecret: z.string().optional(),
    githubAuthType: z.enum(["oauth-device", "pat"]).optional(),
    githubAccessScope: z.string().optional(),
  });
  return schema.parse(JSON.parse(raw));
}

export async function writeCredentialsFile(
  credentials: Partial<AppCredentials>,
  baseDir = process.cwd(),
): Promise<string> {
  const target = resolveCredentialsPath(baseDir);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(credentials, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  return target;
}

export async function deleteCredentialsFile(
  baseDir = process.cwd(),
): Promise<void> {
  const target = resolveCredentialsPath(baseDir);
  if (existsSync(target)) {
    await rm(target, { force: true });
  }
}

export function redactConfigForDisplay<T extends Record<string, unknown>>(
  input: T,
): T {
  const clone: Record<string, unknown> = { ...input };
  for (const key of ["githubToken", "aiApiKey", "githubClientSecret"]) {
    if (clone[key] !== undefined) {
      clone[key] = "***redacted***";
    }
  }
  return clone as T;
}
