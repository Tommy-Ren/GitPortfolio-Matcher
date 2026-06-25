import { hashText } from "../../shared/utils/hash.js";
import type { ReadmeRecord } from "../../domain/types.js";

export function decodeGithubReadmeContent(content: string): string {
  const normalized = content.replace(/\n/g, "");
  return Buffer.from(normalized, "base64").toString("utf8");
}

export function buildMissingReadme(repositoryId: string): ReadmeRecord {
  const now = new Date().toISOString();
  return {
    id: hashText(`${repositoryId}:missing:${now}`),
    repositoryId,
    content: "README not found",
    contentHash: hashText("README not found"),
    status: "missing",
    fetchedAt: now,
  };
}
