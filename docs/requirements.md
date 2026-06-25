# GitPortfolio Matcher - Requirements Document

## 1. Project Overview

**Project Name:** GitPortfolio Matcher

GitPortfolio Matcher is an AI-assisted tool that automatically analyzes all public or authorized GitHub repositories under a user account, extracts each repository's README content, summarizes every project, ranks projects by career value, and recommends the most relevant projects for specific job applications.

The core purpose of this project is to help job seekers quickly identify which GitHub projects should be emphasized in a resume, cover letter, portfolio, or interview preparation when applying to different companies or roles.

Instead of manually reviewing dozens of repositories before each application, users can provide a company name, job description, role title, or target industry. The system then compares the user's GitHub projects against the target context and recommends the strongest projects to highlight.

---

## 2. Problem Statement

Many developers have multiple GitHub repositories, including course projects, personal projects, experiments, tools, web apps, AI projects, games, and unfinished prototypes. However, when applying to jobs, it is difficult to quickly decide:

* Which projects are most relevant to a specific company or role
* Which projects should be included in a resume
* Which projects should be mentioned in a cover letter
* How each project should be summarized professionally
* Which projects are weaker and should be excluded
* How to adapt the project presentation for different companies

Existing GitHub profile tools usually focus on statistics, language charts, contribution graphs, or single-repository summaries. They do not fully automate the job-application-oriented workflow of reading all project READMEs, summarizing each project, ranking project relevance, and generating application-ready recommendations.

This project aims to solve that gap.

---

## 3. Target Users

### Primary Users

* Computer Science students applying for internships or co-op positions
* New graduates preparing resumes and cover letters
* Developers with many GitHub repositories who need better project organization
* Job seekers applying to multiple companies with different technical focuses

### Secondary Users

* Career advisors helping students improve portfolios
* Bootcamp graduates building project-based resumes
* Freelancers who want to generate client-specific portfolio highlights

---

## 4. Core Value Proposition

The system helps users answer:

> "For this specific company or job posting, which GitHub projects should I highlight, and how should I describe them?"

The tool transforms a user's GitHub account from a raw repository list into a structured, ranked, job-application-ready project portfolio.

---

## 5. Main Use Cases

### Use Case 1: Summarize All GitHub Projects

The user enters a GitHub username or connects their GitHub account. The system fetches all repositories, reads each repository's README, and generates a structured summary for every project.

Each project summary should include:

* Project name
* Repository URL
* Main purpose
* Technical stack
* Key features
* Possible role in resume
* Strength level
* Suggested professional description
* Weaknesses or missing information
* Whether the project is suitable for job applications

---

### Use Case 2: Rank Projects by General Career Value

The system ranks all projects based on general employability value.

Ranking criteria may include:

* Technical complexity
* Real-world usefulness
* Completeness
* Code quality signals from README
* Clarity of project description
* Relevance to common software roles
* Use of modern technologies
* Evidence of problem-solving
* Evidence of teamwork, deployment, testing, or architecture

The output should separate projects into categories:

* Strong resume projects
* Good supporting projects
* Niche or role-specific projects
* Weak or experimental projects
* Projects that need README improvement

---

### Use Case 3: Recommend Projects for a Specific Company or Role

The user provides one or more of the following:

* Company name
* Job title
* Job description
* Required skills
* Preferred skills
* Industry background
* Application type, such as resume, cover letter, or interview preparation

The system then compares the user's project summaries with the target job context and recommends the most relevant projects.

The output should include:

* Top recommended projects
* Why each project matches the role
* Which skills the project demonstrates
* Suggested resume bullet points
* Suggested cover letter paragraph
* Interview talking points
* Projects to avoid mentioning for this role

---

### Use Case 4: Generate Resume Project Section

The user selects a target role or job description. The system generates a resume-ready project section using the most relevant GitHub projects.

The generated section should include:

* Project title
* Technical stack
* 2–4 impact-focused bullet points
* Concise and professional wording
* Role-specific keyword alignment

---

### Use Case 5: Generate Cover Letter Project Highlights

The system recommends which projects to mention in a cover letter and generates a short paragraph connecting the project experience to the target company.

The output should avoid generic wording and should clearly explain:

* Why the selected project is relevant
* What technical ability it demonstrates
* How it connects to the company's product, mission, or role requirements

---

### Use Case 6: Improve Weak GitHub READMEs

If a repository README is too short, unclear, or missing key information, the system should identify the issue and suggest improvements.

Suggested README improvements may include:

* Better project overview
* Installation instructions
* Tech stack section
* Feature list
* Screenshots or demo links
* Architecture explanation
* Resume-friendly summary
* Clearer problem statement

---

## 6. Functional Requirements

### 6.1 GitHub Repository Collection

The system shall allow users to provide a GitHub username or authenticate with GitHub.

The system shall fetch all repositories associated with the user, including:

* Public repositories
* Private repositories, if the user provides proper authentication
* Forked repositories, optionally included or excluded
* Archived repositories, optionally included or excluded

Repository metadata should include:

* Repository name
* URL
* Description
* Primary language
* Topics
* Stars
* Fork count
* Last updated date
* Visibility
* Whether it is forked
* Whether it is archived
* Default branch

---

### 6.2 README Extraction

The system shall fetch the README file for each repository.

Supported README formats should include:

* `README.md`
* `README.rst`
* `README.txt`
* `README`
* Other README variants supported by GitHub API

The system shall only use README content as the default source for project summarization.

If a repository has no README, the system should mark it as:

```text
README not found
```

and optionally generate a recommendation that the user should add one.

---

### 6.3 GitHub API and gh CLI Support

The system shall support repository and README collection through at least one of the following methods:

#### Option A: GitHub REST API

The system can use GitHub REST API to:

* List repositories
* Fetch README content
* Fetch repository metadata

#### Option B: GitHub CLI

The system can optionally support `gh` CLI as a local workflow.

Example commands may include:

```bash
gh repo list <username> --limit 200 --json name,url,description,primaryLanguage
gh api -H "Accept: application/vnd.github.raw" /repos/<username>/<repo>/readme
```

The project should be designed so that either GitHub API or `gh` CLI can be used as the data source.

---

### 6.4 AI Provider Integration

The system shall allow users to configure their own AI API provider.

Supported providers may include:

* OpenAI
* Anthropic
* Google Gemini
* Local LLMs through Ollama
* OpenAI-compatible API endpoints

The system should not require a hardcoded API key.

Users should be able to provide API configuration through:

* Environment variables
* Local config file
* Web UI settings
* CLI flags

Example environment variables:

```bash
AI_PROVIDER=openai
AI_API_KEY=your_api_key
AI_MODEL=gpt-4.1
```

The system shall allow users to switch between different AI models.

---

### 6.5 Project Summarization

For each repository, the AI module shall generate a structured summary based only on the README content and repository metadata.

Each summary should include:

```markdown
## Project Name

- Repository:
- Tech Stack:
- Project Type:
- Main Purpose:
- Key Features:
- Technical Highlights:
- Career Value:
- Best-Fit Roles:
- Resume Suitability:
- Cover Letter Suitability:
- Weaknesses:
- Suggested Improvement:
```

The system should avoid hallucinating features not present in the README.

If the README is unclear, the summary should explicitly state that the available information is limited.

---

### 6.6 Project Classification

The system shall classify each project into one or more categories.

Possible categories include:

* Full-stack web application
* Front-end application
* Back-end service
* AI / machine learning project
* Data science project
* Game development project
* Developer tool
* Systems / networking project
* Mobile application
* Course project
* Research project
* Automation script
* Experimental prototype

The classification should help the system match projects to job descriptions.

---

### 6.7 Project Ranking

The system shall rank projects using two types of ranking:

#### General Ranking

Ranks projects by overall career value.

Suggested scoring dimensions:

| Dimension            | Description                                         |
| -------------------- | --------------------------------------------------- |
| Technical Complexity | How technically challenging the project appears     |
| Completeness         | Whether the project appears finished or usable      |
| Resume Value         | Whether the project is suitable for a resume        |
| Role Relevance       | Whether it matches common software roles            |
| Clarity              | Whether the README explains the project well        |
| Differentiation      | Whether the project stands out from common projects |
| Practical Impact     | Whether the project solves a real problem           |

#### Targeted Ranking

Ranks projects based on a specific company, role, or job description.

Suggested scoring dimensions:

| Dimension       | Description                                                     |
| --------------- | --------------------------------------------------------------- |
| Skill Match     | Match with required technical skills                            |
| Domain Match    | Match with company industry or product                          |
| Role Match      | Match with job responsibilities                                 |
| Keyword Match   | Match with job description keywords                             |
| Story Value     | Whether the project supports a strong application narrative     |
| Interview Value | Whether the project provides good technical discussion material |

---

### 6.8 Company and Job Context Analysis

The system shall allow users to input a target job context.

Supported input types:

* Company name
* Job title
* Job description text
* Required skills
* Preferred skills
* Company website or description
* User-written notes

The system shall extract:

* Main technical skills
* Product domain
* Business domain
* Engineering focus
* Soft skills emphasized
* Keywords useful for resume tailoring
* Project types likely to be relevant

---

### 6.9 Project Recommendation Engine

Given a job context, the system shall recommend the strongest projects to highlight.

The recommendation output should include:

```markdown
# Recommended Projects for <Company / Role>

## Top Projects to Highlight

### 1. Project Name
- Match Score:
- Why It Matches:
- Relevant Skills:
- Suggested Resume Bullet:
- Suggested Cover Letter Angle:
- Interview Talking Point:

### 2. Project Name
...

## Projects to Avoid or Deprioritize

- Project Name: Reason

## Suggested Application Strategy

- Resume focus:
- Cover letter focus:
- Interview focus:
```

---

### 6.10 Resume Bullet Generation

The system shall generate resume bullet points for selected projects.

Bullet points should be:

* Concise
* Action-oriented
* Technical
* Role-specific
* Based on available project information
* Free from exaggerated claims

Example format:

```markdown
- Built a full-stack project recommendation tool that analyzes GitHub repository READMEs, summarizes project strengths using LLM APIs, and ranks projects by relevance to specific job descriptions.
```

---

### 6.11 Cover Letter Paragraph Generation

The system shall generate a short cover letter paragraph connecting selected projects to the target role.

The paragraph should:

* Mention 1–2 strongest projects
* Explain why they are relevant
* Connect technical experience to the company's needs
* Avoid sounding generic
* Avoid overclaiming

---

### 6.12 Export Features

The system shall support exporting results in multiple formats.

Required export formats:

* Markdown
* JSON
* Plain text

Optional export formats:

* PDF
* DOCX
* HTML
* Resume-ready LaTeX section

Possible exports:

* Full GitHub project summary report
* Ranked project list
* Target-company recommendation report
* Resume project section
* Cover letter project paragraph
* README improvement report

---

## 7. Non-Functional Requirements

### 7.1 Accuracy

The system should clearly separate information directly found in the README from AI-generated interpretation.

The system should avoid inventing technologies, features, metrics, or impact numbers that are not supported by the README.

---

### 7.2 Privacy

The system may process private repositories if the user provides a GitHub token.

Private repository content should not be stored remotely unless the user explicitly enables cloud storage.

API keys should never be exposed in logs or exported files.

---

### 7.3 Configurability

The user should be able to configure:

* GitHub username
* GitHub token
* AI provider
* AI model
* Maximum repositories to analyze
* Whether to include forks
* Whether to include archived repositories
* Output format
* Ranking criteria weights
* Resume style preference
* Cover letter style preference

---

### 7.4 Performance

The system should handle at least 100 repositories in one full analysis run.

The system should cache README content and AI summaries to avoid unnecessary repeated API calls.

The system should support incremental updates, only re-analyzing repositories whose README content has changed.

---

### 7.5 Reliability

The system should handle:

* Missing README files
* Empty README files
* GitHub API rate limits
* Invalid GitHub usernames
* Private repository permission errors
* AI API failures
* Large README files
* Network errors

---

## 8. Suggested System Architecture

### 8.1 Modules

```text
github-project-relevance-assistant/
├── src/
│   ├── github/
│   │   ├── fetchRepos.ts
│   │   ├── fetchReadme.ts
│   │   └── githubClient.ts
│   ├── ai/
│   │   ├── aiClient.ts
│   │   ├── prompts.ts
│   │   └── summarizeProject.ts
│   ├── analysis/
│   │   ├── classifyProject.ts
│   │   ├── rankProjects.ts
│   │   ├── matchJobContext.ts
│   │   └── recommendProjects.ts
│   ├── export/
│   │   ├── exportMarkdown.ts
│   │   ├── exportJson.ts
│   │   └── exportText.ts
│   ├── cli/
│   │   └── index.ts
│   └── config/
│       └── loadConfig.ts
├── data/
│   ├── raw/
│   ├── summaries/
│   └── reports/
├── examples/
├── README.md
└── requirements.md
```

---

## 9. Data Model

### 9.1 Repository Metadata

```ts
type Repository = {
  name: string;
  url: string;
  description?: string;
  primaryLanguage?: string;
  topics?: string[];
  stars?: number;
  forks?: number;
  updatedAt?: string;
  isFork: boolean;
  isArchived: boolean;
  visibility: "public" | "private";
  defaultBranch: string;
};
```

---

### 9.2 README Record

```ts
type ReadmeRecord = {
  repoName: string;
  repoUrl: string;
  readmePath?: string;
  content: string;
  contentHash: string;
  fetchedAt: string;
  status: "found" | "missing" | "error";
};
```

---

### 9.3 Project Summary

```ts
type ProjectSummary = {
  repoName: string;
  repoUrl: string;
  projectType: string[];
  techStack: string[];
  mainPurpose: string;
  keyFeatures: string[];
  technicalHighlights: string[];
  careerValue: string;
  bestFitRoles: string[];
  resumeSuitability: "strong" | "medium" | "weak";
  coverLetterSuitability: "strong" | "medium" | "weak";
  weaknesses: string[];
  suggestedImprovements: string[];
};
```

---

### 9.4 Job Context

```ts
type JobContext = {
  companyName?: string;
  jobTitle?: string;
  jobDescription?: string;
  requiredSkills: string[];
  preferredSkills: string[];
  domainKeywords: string[];
  softSkills: string[];
  roleFocus: string[];
};
```

---

### 9.5 Project Recommendation

```ts
type ProjectRecommendation = {
  repoName: string;
  matchScore: number;
  reason: string;
  matchedSkills: string[];
  matchedDomains: string[];
  suggestedResumeBullets: string[];
  suggestedCoverLetterAngle: string;
  interviewTalkingPoints: string[];
};
```

---

## 10. AI Prompt Requirements

### 10.1 Project Summary Prompt

The AI should be instructed to:

* Use only README content and repository metadata
* Avoid unsupported claims
* Identify unclear or missing information
* Write in a professional job-application style
* Extract technical stack, features, and career value
* Classify project type
* Recommend whether the project is resume-worthy

---

### 10.2 Job Matching Prompt

The AI should be instructed to:

* Analyze the target job context
* Extract required skills and role expectations
* Compare every project summary against the job context
* Rank projects by relevance
* Explain why each project is or is not suitable
* Generate resume and cover letter suggestions

---

## 11. Example CLI Workflow

### Step 1: Fetch all repositories

```bash
repo-match fetch --user <github-username>
```

### Step 2: Fetch all READMEs

```bash
repo-match readmes --user <github-username>
```

### Step 3: Summarize all projects

```bash
repo-match summarize --provider openai --model gpt-4.1
```

### Step 4: Analyze a job description

```bash
repo-match match --job ./jobs/company-job-description.txt
```

### Step 5: Export application-ready recommendations

```bash
repo-match export --format markdown --output ./reports/company-recommendation.md
```

---

## 12. Example Output

```markdown
# Project Recommendations for Front-End Developer Role

## Strongest Projects

### 1. Portfolio Web App
- Match Score: 92/100
- Why It Matches: Demonstrates React, TypeScript, UI design, and front-end architecture.
- Relevant Skills: React, TypeScript, responsive design, component-based development.
- Suggested Resume Bullet:
  - Built a responsive portfolio web application using React and TypeScript, focusing on reusable components, clean UI structure, and project-based presentation.
- Suggested Cover Letter Angle:
  - This project demonstrates hands-on experience with front-end development and user-facing product design, which directly aligns with the role's focus on building polished web interfaces.

### 2. Full-Stack Task Manager
- Match Score: 86/100
- Why It Matches: Shows full-stack engineering ability and practical product thinking.
```

---

## 13. MVP Scope

The first version should focus on the following features:

### MVP Features

* Input GitHub username
* Fetch public repositories
* Fetch README for each repository
* Summarize each project using user-provided AI API key
* Rank all projects by general career value
* Accept a pasted job description
* Recommend top 3–5 projects for that job
* Generate Markdown report
* Export JSON data
* Cache results locally

### Out of Scope for MVP

* Full web dashboard
* PDF export
* DOCX export
* Browser extension
* Automatic resume editing
* Automatic cover letter submission
* Multi-user cloud accounts
* Private repository support, unless simple token support is easy to add

---

## 14. Future Enhancements

Potential future features include:

* Web dashboard
* GitHub OAuth login
* Private repository analysis
* Resume PDF generation
* Cover letter generation
* LinkedIn project description generation
* GitHub profile README generation
* README quality scoring
* Automatic README improvement pull requests
* Browser extension for job pages
* Integration with job boards
* Multi-language support
* Local-only AI mode using Ollama
* Batch mode for multiple companies
* Application history tracking
* Project-to-skill graph visualization

---

## 15. Success Metrics

The project can be considered successful if it can:

* Analyze at least 50 repositories from a GitHub account
* Correctly extract README content from most repositories
* Generate useful project summaries without major hallucinations
* Rank projects in a way that feels reasonable to the user
* Recommend role-relevant projects for different job descriptions
* Produce resume and cover letter suggestions that require minimal manual editing
* Reduce the time needed to choose projects for a job application

---

## 16. Risks and Limitations

### README Quality Dependency

The system relies heavily on README content. If a README is poor, outdated, or missing, the generated summary may be incomplete.

Mitigation:

* Clearly flag weak READMEs
* Suggest README improvements
* Allow optional manual notes per project in future versions

---

### AI Hallucination

AI models may infer unsupported details.

Mitigation:

* Require the AI to mark uncertain information
* Ask the AI to use only README-supported facts
* Keep raw README excerpts available for verification
* Add a confidence score to every summary

---

### API Cost

Summarizing many repositories may cost money when using paid AI APIs.

Mitigation:

* Cache summaries
* Use cheaper models for first-pass classification
* Only use stronger models for final resume and cover letter generation
* Support local LLMs

---

### GitHub Rate Limits

GitHub API usage may be rate-limited.

Mitigation:

* Support authenticated GitHub tokens
* Cache repository metadata and README content
* Add retry and backoff logic

---

## 17. Recommended Tech Stack

### CLI-First Version

* Language: TypeScript / Node.js
* GitHub API: Octokit or GitHub REST API
* CLI Framework: Commander.js or Clack
* AI API: OpenAI-compatible client abstraction
* Storage: Local JSON files or SQLite
* Export: Markdown and JSON

### Web Version

* Frontend: React + TypeScript
* Backend: Node.js / Express / Next.js API routes
* Database: SQLite for local app, PostgreSQL for hosted version
* Authentication: GitHub OAuth
* AI Integration: Provider-agnostic API layer

---

## 18. Suggested Development Milestones

### Milestone 1: GitHub Data Collection

* Fetch repository list
* Fetch README content
* Save raw data locally
* Handle missing README files

### Milestone 2: AI Summarization

* Add AI provider configuration
* Generate structured project summaries
* Cache summaries
* Export all summaries to Markdown

### Milestone 3: Project Ranking

* Add general career-value scoring
* Classify projects by type and role relevance
* Generate ranked project report

### Milestone 4: Job Matching

* Accept job description input
* Extract company and role context
* Match project summaries against job requirements
* Recommend strongest projects

### Milestone 5: Application Output

* Generate resume bullets
* Generate cover letter project paragraphs
* Export company-specific recommendation reports

### Milestone 6: Polish and Portfolio Presentation

* Improve README
* Add screenshots or demo output
* Add example reports
* Add tests
* Add configuration documentation

---

## 19. Project Positioning for Resume

This project can be described as:

```markdown
Built an AI-assisted GitHub portfolio analysis tool that fetches all repositories from a user's GitHub account, extracts README content, summarizes project strengths using configurable LLM APIs, and ranks projects by relevance to specific job descriptions for resume and cover letter customization.
```

Possible resume bullets:

```markdown
- Developed a CLI-based automation tool that integrates with GitHub API to batch collect repository metadata and README content across an entire GitHub account.
- Designed an AI-powered project ranking pipeline that summarizes repositories, evaluates career value, and recommends the most relevant projects for specific job descriptions.
- Implemented configurable LLM provider support, allowing users to connect their own AI API keys and generate resume bullets, cover letter paragraphs, and project recommendation reports.
- Built a Markdown and JSON export workflow to support fast, repeatable resume and cover letter tailoring for multiple company applications.
```

---

## 20. Final Goal

The final product should act as a personal career assistant for developers.

Given a GitHub account and a target job posting, the system should automatically answer:

```text
Which of my GitHub projects should I emphasize for this role, why are they relevant, and how should I describe them professionally?
```

The project should demonstrate strong ability in API integration, AI workflow design, automation, developer tooling, data processing, and practical career-focused product thinking.
