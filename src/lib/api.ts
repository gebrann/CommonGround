import type {
  Category,
  DataScope,
  FieldErrors,
  ImpactStats,
  ProblemDetail,
  ProblemInput,
  ProblemStatus,
  ProblemSummary,
  SampleDataStatus,
  SolutionInput,
  SortOption,
  StatusUpdateInput,
} from './types';

export class ApiError extends Error {
  status: number;
  fieldErrors: FieldErrors;

  constructor(message: string, status: number, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const payload = (data && typeof data === 'object' ? data : {}) as {
      error?: string;
      fieldErrors?: FieldErrors;
    };
    throw new ApiError(
      payload.error || `Request failed with status ${response.status}.`,
      response.status,
      payload.fieldErrors || {}
    );
  }

  return data as T;
}

export interface ListProblemsParams {
  scope: DataScope;
  search?: string;
  category?: Category | 'All';
  status?: ProblemStatus | 'All';
  sort?: SortOption;
}

export async function listProblems(params: ListProblemsParams): Promise<ProblemSummary[]> {
  const query = new URLSearchParams();
  query.set('scope', params.scope);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.category && params.category !== 'All') query.set('category', params.category);
  if (params.status && params.status !== 'All') query.set('status', params.status);
  if (params.sort) query.set('sort', params.sort);

  const data = await request<{ problems: ProblemSummary[] }>(`/api/problems?${query.toString()}`);
  return data.problems;
}

export async function getProblem(id: string): Promise<ProblemDetail> {
  const data = await request<{ problem: ProblemDetail }>(`/api/problems/${encodeURIComponent(id)}`);
  return data.problem;
}

export async function createProblem(input: ProblemInput): Promise<ProblemDetail> {
  const data = await request<{ problem: ProblemDetail }>('/api/problems', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.problem;
}

export async function submitSolution(problemId: string, input: SolutionInput): Promise<ProblemDetail> {
  const data = await request<{ problem: ProblemDetail }>(
    `/api/problems/${encodeURIComponent(problemId)}/solutions`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  );
  return data.problem;
}

export async function updateStatus(problemId: string, input: StatusUpdateInput): Promise<ProblemDetail> {
  const data = await request<{ problem: ProblemDetail }>(
    `/api/problems/${encodeURIComponent(problemId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    }
  );
  return data.problem;
}

export async function getImpactStats(scope: DataScope): Promise<ImpactStats> {
  return request<ImpactStats>(`/api/stats?scope=${encodeURIComponent(scope)}`);
}

export async function getSampleStatus(): Promise<SampleDataStatus> {
  return request<SampleDataStatus>('/api/sample-data/status');
}

export async function loadSampleData(): Promise<SampleDataStatus & { loaded: boolean; alreadyLoaded?: boolean }> {
  return request<SampleDataStatus & { loaded: boolean; alreadyLoaded?: boolean }>('/api/sample-data/load', {
    method: 'POST',
  });
}

export async function clearSampleData(): Promise<SampleDataStatus & { deletedProblems: number }> {
  return request<SampleDataStatus & { deletedProblems: number }>('/api/sample-data', {
    method: 'DELETE',
  });
}
