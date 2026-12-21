import { addSolution, getProblemStatusRow } from '../../../lib/db';
import { jsonResponse, readJsonBody } from '../../../lib/http';
import type { Env } from '../../../lib/types';
import { validateId, validateSolutionInput } from '../../../lib/validation';

export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  const rawId = typeof params.id === 'string' ? params.id : '';
  const problemId = decodeURIComponent(rawId);
  if (!validateId(problemId)) {
    return jsonResponse({ error: 'Invalid problem ID.' }, 400);
  }

  const existing = await getProblemStatusRow(env.DB, problemId);
  if (!existing) {
    return jsonResponse({ error: 'Problem not found.' }, 404);
  }

  const body = await readJsonBody(request);
  const validated = validateSolutionInput(body);
  if (!validated.ok) {
    return jsonResponse({ error: 'Please fix the highlighted fields.', fieldErrors: validated.errors }, 400);
  }

  const updated = await addSolution(env.DB, existing, validated.value);
  return jsonResponse({ problem: updated }, 201);
};
