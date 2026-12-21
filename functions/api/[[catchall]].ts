import { jsonResponse } from '../lib/http';
import type { Env } from '../lib/types';

export const onRequest: PagesFunction<Env> = async () => {
  return jsonResponse({ error: 'API route not found.' }, 404);
};
