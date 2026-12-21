import type { Category, DataScope, ProblemStatus } from './constants';

export interface Env {
  DB: D1Database;
  CORS_ORIGIN?: string;
}

export interface SolutionRecord {
  id: string;
  problemId: string;
  title: string;
  details: string;
  authorName: string;
  isSample: boolean;
  createdAt: string;
}

export interface StatusHistoryRecord {
  id: string;
  problemId: string;
  fromStatus: ProblemStatus | null;
  toStatus: ProblemStatus;
  note: string;
  changedBy: string;
  isSample: boolean;
  createdAt: string;
}

export interface ProblemSummaryRecord {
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

export interface ProblemDetailRecord extends ProblemSummaryRecord {
  solutions: SolutionRecord[];
  statusHistory: StatusHistoryRecord[];
}

export interface StatsResult {
  scope: DataScope;
  totalProblems: number;
  newCount: number;
  inProgressCount: number;
  resolvedCount: number;
  totalSolutions: number;
  problemsWithSolutions: number;
  resolutionRate: number;
  byStatus: Record<ProblemStatus, number>;
  byCategory: Array<{ category: Category; total: number; resolved: number }>;
}

export interface SampleStatusResult {
  loaded: boolean;
  sampleProblemCount: number;
  sampleSolutionCount: number;
  realProblemCount: number;
}
