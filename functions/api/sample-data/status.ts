import { getSampleStatus } from '../../lib/db';
import { jsonResponse } from '../../lib/http';
import type { Env } from '../../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const status = await getSampleStatus(env.DB);
  return jsonResponse(status);
};
