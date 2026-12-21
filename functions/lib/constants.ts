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

export const SORTS = ['newest', 'most_solutions', 'recently_updated'] as const;

export type SortOption = (typeof SORTS)[number];

export const SCOPES = ['real', 'sample'] as const;

export type DataScope = (typeof SCOPES)[number];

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
  searchMax: 120,
  maxBodyBytes: 64 * 1024,
} as const;
