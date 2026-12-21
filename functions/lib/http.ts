import { LIMITS } from './constants';

export class HttpError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function isHttpError(error: unknown): error is HttpError {
  return (
    error instanceof HttpError ||
    (error !== null &&
      typeof error === 'object' &&
      'name' in error &&
      error.name === 'HttpError' &&
      'status' in error &&
      typeof error.status === 'number' &&
      'message' in error &&
      typeof error.message === 'string')
  );
}

export function withSecurityHeaders(headers: Headers): Headers {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return headers;
}

export function jsonResponse(payload: unknown, status = 200): Response {
  const headers = withSecurityHeaders(
    new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
  );
  return new Response(JSON.stringify(payload), { status, headers });
}

export async function readJsonBody(request: Request): Promise<unknown> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > LIMITS.maxBodyBytes) {
    throw new HttpError('Request payload is too large.', 413);
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > LIMITS.maxBodyBytes) {
    throw new HttpError('Request payload is too large.', 413);
  }

  const raw = new TextDecoder().decode(buffer);
  if (!raw.trim()) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError('Request body must be valid JSON.', 400);
  }
}

export function getCorsHeaders(request: Request, corsOrigin?: string): Record<string, string> {
  if (!corsOrigin) return {};
  const allowedOrigins = corsOrigin
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const origin = request.headers.get('origin');
  if (!origin || !allowedOrigins.includes(origin)) {
    return {};
  }
  return {
    'Access-Control-Allow-Origin': origin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}
