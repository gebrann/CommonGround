import { getProblemStatusRow, updateProblemStatus } from '../../../lib/db';
import { jsonResponse, readJsonBody } from '../../../lib/http';
import type { Env } from '../../../lib/types';
import { validateId, validateStatusUpdateInput } from '../../../lib/validation';

export const onRequestPatch: PagesFunction<Env> = async ({ params, request, env }) => {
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
  const validated = validateStatusUpdateInput(body, existing.status);
  if (!validated.ok) {
    return jsonResponse({ error: 'Please fix the highlighted fields.', fieldErrors: validated.errors }, 400);
  }

  const updated = await updateProblemStatus(env.DB, existing, validated.value);
  return jsonResponse({ problem: updated });
};
