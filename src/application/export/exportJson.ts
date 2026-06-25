import type { FinalReport } from "../../domain/types.js";
import { buildReport } from "./buildReport.js";

export function exportJson(report: FinalReport): string {
  return JSON.stringify(buildReport(report), null, 2);
}
