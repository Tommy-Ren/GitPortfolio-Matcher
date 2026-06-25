import { z } from "zod";

export const configSchema = z.object({
  githubToken: z.string().optional(),
  githubUser: z.string().optional(),
  aiApiKey: z.string().optional(),
  aiProvider: z.enum(["offline", "openai-compatible"]),
  aiModel: z.string().min(1),
  aiBaseUrl: z.string().url().optional(),
  dbPath: z.string().min(1),
  dataDir: z.string().min(1),
  includeForks: z.boolean(),
  includeArchived: z.boolean(),
  maxRepositories: z.number().int().positive(),
  concurrency: z.number().int().positive(),
  outputDir: z.string().min(1),
  promptVersion: z.string().min(1),
});

export type ConfigSchema = z.infer<typeof configSchema>;
