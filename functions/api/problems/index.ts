import { createProblem, listProblems } from '../../lib/db';
import { jsonResponse, readJsonBody } from '../../lib/http';
import type { Env } from '../../lib/types';
import { parseListQuery, validateProblemInput } from '../../lib/validation';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const parsed = parseListQuery(url.searchParams);
  if (!parsed.ok) {
    return jsonResponse({ error: parsed.error }, 400);
  }
  const problems = await listProblems(env.DB, parsed.value);
  return jsonResponse({ problems, scope: parsed.value.scope });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await readJsonBody(request);
  const validated = validateProblemInput(body);
  if (!validated.ok) {
    return jsonResponse({ error: 'Please fix the highlighted fields.', fieldErrors: validated.errors }, 400);
  }
  const problem = await createProblem(env.DB, validated.value);
  return jsonResponse({ problem }, 201);
};
