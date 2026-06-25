import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";

export type SqliteDb = Database.Database;

const schema = `
CREATE TABLE IF NOT EXISTS repositories (
  id TEXT PRIMARY KEY,
  github_owner TEXT NOT NULL,
  name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NULL,
  primary_language TEXT NULL,
  topics_json TEXT NOT NULL,
  stars INTEGER NULL,
  forks INTEGER NULL,
  updated_at_github TEXT NULL,
  is_fork INTEGER NOT NULL,
  is_archived INTEGER NOT NULL,
  visibility TEXT NOT NULL,
  default_branch TEXT NOT NULL,
  created_at_local TEXT NOT NULL,
  updated_at_local TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_repositories_owner_name
  ON repositories(github_owner, name);

CREATE INDEX IF NOT EXISTS idx_repositories_updated_at_github
  ON repositories(updated_at_github);

CREATE TABLE IF NOT EXISTS readmes (
  id TEXT PRIMARY KEY,
  repository_id TEXT NOT NULL REFERENCES repositories(id),
  readme_path TEXT NULL,
  content TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  error_message TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_readmes_repository_id
  ON readmes(repository_id);

CREATE INDEX IF NOT EXISTS idx_readmes_content_hash
  ON readmes(content_hash);

CREATE TABLE IF NOT EXISTS project_summaries (
  id TEXT PRIMARY KEY,
  repository_id TEXT NOT NULL REFERENCES repositories(id),
  readme_id TEXT NOT NULL REFERENCES readmes(id),
  model_name TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  confidence_score REAL NOT NULL,
  is_supported_by_readme INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_project_summaries_repository_id
  ON project_summaries(repository_id);

CREATE INDEX IF NOT EXISTS idx_project_summaries_readme_id
  ON project_summaries(readme_id);

CREATE INDEX IF NOT EXISTS idx_project_summaries_prompt_version
  ON project_summaries(prompt_version);

CREATE TABLE IF NOT EXISTS job_contexts (
  id TEXT PRIMARY KEY,
  company_name TEXT NULL,
  job_title TEXT NULL,
  job_description TEXT NULL,
  required_skills_json TEXT NOT NULL,
  preferred_skills_json TEXT NOT NULL,
  domain_keywords_json TEXT NOT NULL,
  soft_skills_json TEXT NOT NULL,
  role_focus_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recommendations (
  id TEXT PRIMARY KEY,
  job_context_id TEXT NOT NULL REFERENCES job_contexts(id),
  repository_id TEXT NOT NULL REFERENCES repositories(id),
  repo_name TEXT NULL,
  repo_url TEXT NULL,
  match_score REAL NOT NULL,
  reason TEXT NOT NULL,
  matched_skills_json TEXT NOT NULL,
  matched_domains_json TEXT NOT NULL,
  resume_bullets_json TEXT NOT NULL,
  cover_letter_angle TEXT NOT NULL,
  talking_points_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_recommendations_job_context_id_score
  ON recommendations(job_context_id, match_score DESC);

CREATE TABLE IF NOT EXISTS analysis_runs (
  id TEXT PRIMARY KEY,
  run_type TEXT NOT NULL,
  status TEXT NOT NULL,
  repo_count INTEGER NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT NULL,
  error_message TEXT NULL
);
`;

export function openDatabase(dbPath: string): SqliteDb {
  mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(schema);
  return db;
}
