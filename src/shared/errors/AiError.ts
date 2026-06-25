import { AppError } from "./AppError.js";

export class AiError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, "AI_ERROR", cause);
    this.name = "AiError";
  }
}
