import { loadSampleData } from '../../lib/db';
import { jsonResponse } from '../../lib/http';
import type { Env } from '../../lib/types';

export const onRequestPost: PagesFunction<Env> = async ({ env }) => {
  const result = await loadSampleData(env.DB);
  return jsonResponse(result);
};
