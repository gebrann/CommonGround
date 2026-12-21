import { getProblemById } from '../../../lib/db';
import { jsonResponse } from '../../../lib/http';
import type { Env } from '../../../lib/types';
import { validateId } from '../../../lib/validation';

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const rawId = typeof params.id === 'string' ? params.id : '';
  const problemId = decodeURIComponent(rawId);
  if (!validateId(problemId)) {
    return jsonResponse({ error: 'Invalid problem ID.' }, 400);
  }

  const problem = await getProblemById(env.DB, problemId);
  if (!problem) {
    return jsonResponse({ error: 'Problem not found.' }, 404);
  }

  return jsonResponse({ problem });
};
