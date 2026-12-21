import { clearSampleData } from '../../lib/db';
import { jsonResponse } from '../../lib/http';
import type { Env } from '../../lib/types';

export const onRequestDelete: PagesFunction<Env> = async ({ env }) => {
  const result = await clearSampleData(env.DB);
  return jsonResponse(result);
};
