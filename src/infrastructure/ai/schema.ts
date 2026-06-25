import { z } from "zod";

export const projectSummaryBodySchema = z.object({
  repoName: z.string(),
  repoUrl: z.string(),
  projectType: z.array(z.string()),
  techStack: z.array(z.string()),
  mainPurpose: z.string(),
  keyFeatures: z.array(z.string()),
  technicalHighlights: z.array(z.string()),
  careerValue: z.string(),
  bestFitRoles: z.array(z.string()),
  resumeSuitability: z.enum(["strong", "medium", "weak"]),
  coverLetterSuitability: z.enum(["strong", "medium", "weak"]),
  weaknesses: z.array(z.string()),
  suggestedImprovements: z.array(z.string()),
  confidenceScore: z.number().min(0).max(1),
  isSupportedByReadme: z.boolean(),
});

export const jobContextBodySchema = z.object({
  companyName: z.string().optional(),
  jobTitle: z.string().optional(),
  jobDescription: z.string().optional(),
  requiredSkills: z.array(z.string()),
  preferredSkills: z.array(z.string()),
  domainKeywords: z.array(z.string()),
  softSkills: z.array(z.string()),
  roleFocus: z.array(z.string()),
});

export const recommendationBodySchema = z.object({
  reason: z.string(),
  matchedSkills: z.array(z.string()),
  matchedDomains: z.array(z.string()),
  suggestedResumeBullets: z.array(z.string()),
  suggestedCoverLetterAngle: z.string(),
  interviewTalkingPoints: z.array(z.string()),
});

export const recommendationListSchema = z.array(
  z.object({
    repositoryId: z.string(),
    repoName: z.string().optional(),
    repoUrl: z.string().optional(),
    matchScore: z.number().min(0).max(100),
    reason: z.string(),
    matchedSkills: z.array(z.string()),
    matchedDomains: z.array(z.string()),
    suggestedResumeBullets: z.array(z.string()),
    suggestedCoverLetterAngle: z.string(),
    interviewTalkingPoints: z.array(z.string()),
  }),
);
