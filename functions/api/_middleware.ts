import { getCorsHeaders, isHttpError, jsonResponse, withSecurityHeaders } from '../lib/http';
import type { Env } from '../lib/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, next } = context;
  const corsHeaders = getCorsHeaders(request, env.CORS_ORIGIN);

  if (request.method === 'OPTIONS') {
    const headers = withSecurityHeaders(new Headers(corsHeaders));
    return new Response(null, { status: 204, headers });
  }

  try {
    const response = await next();
    const headers = withSecurityHeaders(new Headers(response.headers));
    for (const [key, value] of Object.entries(corsHeaders)) {
      headers.set(key, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (error) {
    if (isHttpError(error)) {
      const response = jsonResponse({ error: error.message }, error.status);
      for (const [key, value] of Object.entries(corsHeaders)) {
        response.headers.set(key, value);
      }
      return response;
    }

    console.error('[CommonGround Pages API error]', error);
    const response = jsonResponse({ error: 'An unexpected server error occurred.' }, 500);
    for (const [key, value] of Object.entries(corsHeaders)) {
      response.headers.set(key, value);
    }
    return response;
  }
};
