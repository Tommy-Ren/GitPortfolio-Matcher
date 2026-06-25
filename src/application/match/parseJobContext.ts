import type { AiProvider } from "../../domain/ports.js";

export async function parseJobContext(input: {
  text: string;
  provider: AiProvider;
}) {
  return input.provider.extractJobContext({
    text: input.text,
    modelName: "job-context-parser",
  });
}
