export const CATEGORIES = [
  'Facilities',
  'Safety',
  'Environment',
  'Accessibility',
  'Technology',
  'Transit',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const STATUSES = ['New', 'In Progress', 'Resolved'] as const;

export type ProblemStatus = (typeof STATUSES)[number];

export type SortOption = 'newest' | 'most_solutions' | 'recently_updated';

export type DataScope = 'real' | 'sample';

export type AppView = 'explore' | 'impact';

export const LIMITS = {
  titleMin: 4,
  titleMax: 120,
  descriptionMin: 10,
  descriptionMax: 2000,
  locationMin: 2,
  locationMax: 140,
  nameMax: 60,
  solutionTitleMin: 4,
  solutionTitleMax: 120,
  solutionDetailsMin: 10,
  solutionDetailsMax: 1500,
  noteMax: 400,
} as const;

export interface Solution {
  id: string;
  problemId: string;
  title: string;
  details: string;
  authorName: string;
  isSample: boolean;
  createdAt: string;
}

export interface StatusHistoryEntry {
  id: string;
  problemId: string;
  fromStatus: ProblemStatus | null;
  toStatus: ProblemStatus;
  note: string;
  changedBy: string;
  isSample: boolean;
  createdAt: string;
}

export interface ProblemSummary {
  id: string;
  title: string;
  description: string;
  category: Category;
  location: string;
  status: ProblemStatus;
  reporterName: string;
  isSample: boolean;
  solutionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProblemDetail extends ProblemSummary {
  solutions: Solution[];
  statusHistory: StatusHistoryEntry[];
}

export interface CategoryBreakdown {
  category: Category;
  total: number;
  resolved: number;
}

export interface ImpactStats {
  scope: DataScope;
  totalProblems: number;
  newCount: number;
  inProgressCount: number;
  resolvedCount: number;
  totalSolutions: number;
  problemsWithSolutions: number;
  resolutionRate: number;
  byStatus: Record<ProblemStatus, number>;
  byCategory: CategoryBreakdown[];
}

export interface SampleDataStatus {
  loaded: boolean;
  sampleProblemCount: number;
  sampleSolutionCount: number;
  realProblemCount: number;
}

export interface ProblemInput {
  title: string;
  description: string;
  category: Category;
  location: string;
  reporterName: string;
}

export interface SolutionInput {
  title: string;
  details: string;
  authorName: string;
}

export interface StatusUpdateInput {
  status: ProblemStatus;
  note: string;
  changedBy: string;
}

export type FieldErrors = Record<string, string>;
