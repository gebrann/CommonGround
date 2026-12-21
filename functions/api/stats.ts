import { getStats } from '../lib/db';
import { jsonResponse } from '../lib/http';
import type { Env } from '../lib/types';
import { parseScope } from '../lib/validation';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const scope = parseScope(url.searchParams.get('scope'));
  if (!scope) {
    return jsonResponse({ error: 'Invalid scope parameter. Use "real" or "sample".' }, 400);
  }
  const stats = await getStats(env.DB, scope);
  return jsonResponse(stats);
};
