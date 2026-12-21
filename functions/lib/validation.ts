import {
  CATEGORIES,
  LIMITS,
  SCOPES,
  SORTS,
  STATUSES,
  type Category,
  type DataScope,
  type ProblemStatus,
  type SortOption,
} from './constants';

const ID_PATTERN = /^[a-zA-Z0-9_-]{6,64}$/;

export type FieldErrors = Record<string, string>;

export interface ListQuery {
  scope: DataScope;
  search: string;
  category: Category | null;
  status: ProblemStatus | null;
  sort: SortOption;
}

export interface ValidProblemInput {
  title: string;
  description: string;
  category: Category;
  location: string;
  reporterName: string;
}

export interface ValidSolutionInput {
  title: string;
  details: string;
  authorName: string;
}

export interface ValidStatusUpdateInput {
  status: ProblemStatus;
  note: string;
  changedBy: string;
}

function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\r\n/g, '\n');
}

function cleanSingleLine(value: unknown): string {
  return cleanText(value).replace(/\s+/g, ' ');
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function validateId(id: string): boolean {
  return typeof id === 'string' && ID_PATTERN.test(id);
}

export function parseScope(raw: string | null | undefined): DataScope | null {
  if (raw === undefined || raw === null || raw === '') return 'real';
  return (SCOPES as readonly string[]).includes(raw) ? (raw as DataScope) : null;
}

export function parseListQuery(
  searchParams: URLSearchParams
): { ok: true; value: ListQuery } | { ok: false; error: string } {
  const scope = parseScope(searchParams.get('scope'));
  if (!scope) {
    return { ok: false, error: 'Invalid scope parameter. Use "real" or "sample".' };
  }

  const rawCategory = cleanSingleLine(searchParams.get('category') ?? '');
  if (rawCategory && rawCategory !== 'All' && !(CATEGORIES as readonly string[]).includes(rawCategory)) {
    return { ok: false, error: `Invalid category filter: "${rawCategory}".` };
  }

  const rawStatus = cleanSingleLine(searchParams.get('status') ?? '');
  if (rawStatus && rawStatus !== 'All' && !(STATUSES as readonly string[]).includes(rawStatus)) {
    return { ok: false, error: `Invalid status filter: "${rawStatus}".` };
  }

  const rawSort = cleanSingleLine(searchParams.get('sort') ?? '') || 'newest';
  if (!(SORTS as readonly string[]).includes(rawSort)) {
    return { ok: false, error: `Invalid sort option: "${rawSort}".` };
  }

  const search = cleanSingleLine(searchParams.get('search') ?? '').slice(0, LIMITS.searchMax);

  return {
    ok: true,
    value: {
      scope,
      search,
      category: rawCategory && rawCategory !== 'All' ? (rawCategory as Category) : null,
      status: rawStatus && rawStatus !== 'All' ? (rawStatus as ProblemStatus) : null,
      sort: rawSort as SortOption,
    },
  };
}

export function validateProblemInput(
  payload: unknown
): { ok: true; value: ValidProblemInput } | { ok: false; errors: FieldErrors } {
  if (!isPlainObject(payload)) {
    return { ok: false, errors: { _form: 'Request body must be a JSON object.' } };
  }

  const errors: FieldErrors = {};
  const title = cleanSingleLine(payload.title);
  const description = cleanText(payload.description);
  const category = cleanSingleLine(payload.category);
  const location = cleanSingleLine(payload.location);
  const reporterName = cleanSingleLine(payload.reporterName);

  if (title.length < LIMITS.titleMin) {
    errors.title = `Title must be at least ${LIMITS.titleMin} characters.`;
  } else if (title.length > LIMITS.titleMax) {
    errors.title = `Title must be ${LIMITS.titleMax} characters or fewer.`;
  }

  if (description.length < LIMITS.descriptionMin) {
    errors.description = `Description must be at least ${LIMITS.descriptionMin} characters.`;
  } else if (description.length > LIMITS.descriptionMax) {
    errors.description = `Description must be ${LIMITS.descriptionMax} characters or fewer.`;
  }

  if (!(CATEGORIES as readonly string[]).includes(category)) {
    errors.category = 'Please choose a valid category.';
  }

  if (location.length < LIMITS.locationMin) {
    errors.location = `Location must be at least ${LIMITS.locationMin} characters.`;
  } else if (location.length > LIMITS.locationMax) {
    errors.location = `Location must be ${LIMITS.locationMax} characters or fewer.`;
  }

  if (reporterName.length > LIMITS.nameMax) {
    errors.reporterName = `Name must be ${LIMITS.nameMax} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      title,
      description,
      category: category as Category,
      location,
      reporterName: reporterName || 'Anonymous student',
    },
  };
}

export function validateSolutionInput(
  payload: unknown
): { ok: true; value: ValidSolutionInput } | { ok: false; errors: FieldErrors } {
  if (!isPlainObject(payload)) {
    return { ok: false, errors: { _form: 'Request body must be a JSON object.' } };
  }

  const errors: FieldErrors = {};
  const title = cleanSingleLine(payload.title);
  const details = cleanText(payload.details);
  const authorName = cleanSingleLine(payload.authorName);

  if (title.length < LIMITS.solutionTitleMin) {
    errors.title = `Solution summary must be at least ${LIMITS.solutionTitleMin} characters.`;
  } else if (title.length > LIMITS.solutionTitleMax) {
    errors.title = `Solution summary must be ${LIMITS.solutionTitleMax} characters or fewer.`;
  }

  if (details.length < LIMITS.solutionDetailsMin) {
    errors.details = `Please describe the solution in at least ${LIMITS.solutionDetailsMin} characters.`;
  } else if (details.length > LIMITS.solutionDetailsMax) {
    errors.details = `Solution details must be ${LIMITS.solutionDetailsMax} characters or fewer.`;
  }

  if (authorName.length > LIMITS.nameMax) {
    errors.authorName = `Name must be ${LIMITS.nameMax} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      title,
      details,
      authorName: authorName || 'Anonymous student',
    },
  };
}

export function validateStatusUpdateInput(
  payload: unknown,
  currentStatus: ProblemStatus
): { ok: true; value: ValidStatusUpdateInput } | { ok: false; errors: FieldErrors } {
  if (!isPlainObject(payload)) {
    return { ok: false, errors: { _form: 'Request body must be a JSON object.' } };
  }

  const errors: FieldErrors = {};
  const status = cleanSingleLine(payload.status);
  const note = cleanText(payload.note);
  const changedBy = cleanSingleLine(payload.changedBy);

  if (!(STATUSES as readonly string[]).includes(status)) {
    errors.status = 'Status must be New, In Progress, or Resolved.';
  }

  if (note.length > LIMITS.noteMax) {
    errors.note = `Progress note must be ${LIMITS.noteMax} characters or fewer.`;
  }

  if (changedBy.length > LIMITS.nameMax) {
    errors.changedBy = `Name must be ${LIMITS.nameMax} characters or fewer.`;
  }

  if (!errors.status && status === currentStatus && note.length === 0) {
    errors.note = `Status is already "${currentStatus}". Choose a different status or add a progress note.`;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      status: status as ProblemStatus,
      note,
      changedBy: changedBy || 'Community member',
    },
  };
}
