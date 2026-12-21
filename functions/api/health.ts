import { jsonResponse } from '../lib/http';
import type { Env } from '../lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  await env.DB.prepare('SELECT 1 AS ok').first();
  return jsonResponse({ status: 'ok', database: 'd1' });
};
