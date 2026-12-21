import { LIMITS, type FieldErrors, type ProblemInput, type ProblemStatus, type SolutionInput, type StatusUpdateInput } from './types';

export function validateProblemForm(input: ProblemInput): FieldErrors {
  const errors: FieldErrors = {};
  const title = input.title.trim();
  const description = input.description.trim();
  const location = input.location.trim();
  const reporterName = input.reporterName.trim();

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

  if (location.length < LIMITS.locationMin) {
    errors.location = `Location must be at least ${LIMITS.locationMin} characters.`;
  } else if (location.length > LIMITS.locationMax) {
    errors.location = `Location must be ${LIMITS.locationMax} characters or fewer.`;
  }

  if (reporterName.length > LIMITS.nameMax) {
    errors.reporterName = `Name must be ${LIMITS.nameMax} characters or fewer.`;
  }

  return errors;
}

export function validateSolutionForm(input: SolutionInput): FieldErrors {
  const errors: FieldErrors = {};
  const title = input.title.trim();
  const details = input.details.trim();
  const authorName = input.authorName.trim();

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

  return errors;
}

export function validateStatusForm(input: StatusUpdateInput, currentStatus: ProblemStatus): FieldErrors {
  const errors: FieldErrors = {};
  const note = input.note.trim();
  const changedBy = input.changedBy.trim();

  if (note.length > LIMITS.noteMax) {
    errors.note = `Progress note must be ${LIMITS.noteMax} characters or fewer.`;
  }

  if (changedBy.length > LIMITS.nameMax) {
    errors.changedBy = `Name must be ${LIMITS.nameMax} characters or fewer.`;
  }

  if (input.status === currentStatus && note.length === 0) {
    errors.note = `Status is already "${currentStatus}". Choose a different status or add a progress note.`;
  }

  return errors;
}
