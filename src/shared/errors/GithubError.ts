import { AppError } from "./AppError.js";

export class GithubError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, "GITHUB_ERROR", cause);
    this.name = "GithubError";
  }
}
