export function extractJsonPayload(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return trimmed;

  const firstObject = trimmed.indexOf("{");
  const firstArray = trimmed.indexOf("[");
  const start =
    firstObject === -1
      ? firstArray
      : firstArray === -1
        ? firstObject
        : Math.min(firstObject, firstArray);
  if (start === -1) return trimmed;

  const closing = trimmed.endsWith("}") || trimmed.endsWith("]") ? trimmed : trimmed.slice(start);
  return closing.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
}
