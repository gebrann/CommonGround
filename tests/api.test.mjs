import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const migrationSql = readFileSync(resolve(rootDir, 'migrations/0001_initial_schema.sql'), 'utf8');

/**
 * Minimal D1-compatible adapter backed by in-memory SQLite purely for unit/integration
 * testing the Cloudflare Pages Functions handlers without external runtime deps.
 */
function createTestD1(schemaSql) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(schemaSql);

  function createPrepared(sql, boundParams = []) {
    return {
      bind(...params) {
        return createPrepared(sql, params);
      },
      async all() {
        const stmt = sqlite.prepare(sql);
        const results = stmt.all(...boundParams);
        return { success: true, results, meta: { changes: 0 } };
      },
      async first(colName) {
        const stmt = sqlite.prepare(sql);
        const row = stmt.get(...boundParams);
        if (!row) return null;
        return colName ? row[colName] : row;
      },
      async run() {
        const stmt = sqlite.prepare(sql);
        const info = stmt.run(...boundParams);
        return { success: true, results: [], meta: { changes: Number(info.changes ?? 0) } };
      },
      _sql: sql,
      _params: boundParams,
    };
  }

  return {
    prepare(sql) {
      return createPrepared(sql);
    },
    async batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const outputs = [];
        for (const item of statements) {
          const stmt = sqlite.prepare(item._sql);
          const trimmed = item._sql.trim().toUpperCase();
          if (trimmed.startsWith('SELECT') || trimmed.startsWith('WITH')) {
            outputs.push({ success: true, results: stmt.all(...item._params), meta: { changes: 0 } });
          } else {
            const info = stmt.run(...item._params);
            outputs.push({
              success: true,
              results: [],
              meta: { changes: Number(info.changes ?? 0) },
            });
          }
        }
        sqlite.exec('COMMIT');
        return outputs;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      sqlite.close();
    },
  };
}

async function importTsModule(relPath) {
  const result = await esbuild.build({
    entryPoints: [resolve(rootDir, relPath)],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    write: false,
    target: 'es2022',
  });
  const code = result.outputFiles[0].text;
  const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
  return import(url);
}

let db;
let middleware;
let healthFn;
let statsFn;
let sampleStatusFn;
let sampleLoadFn;
let sampleDeleteFn;
let problemsIndexFn;
let problemDetailFn;
let problemSolutionsFn;
let problemStatusFn;
let catchallFn;

before(async () => {
  db = createTestD1(migrationSql);
  [
    middleware,
    healthFn,
    statsFn,
    sampleStatusFn,
    sampleLoadFn,
    sampleDeleteFn,
    problemsIndexFn,
    problemDetailFn,
    problemSolutionsFn,
    problemStatusFn,
    catchallFn,
  ] = await Promise.all([
    importTsModule('functions/api/_middleware.ts'),
    importTsModule('functions/api/health.ts'),
    importTsModule('functions/api/stats.ts'),
    importTsModule('functions/api/sample-data/status.ts'),
    importTsModule('functions/api/sample-data/load.ts'),
    importTsModule('functions/api/sample-data/index.ts'),
    importTsModule('functions/api/problems/index.ts'),
    importTsModule('functions/api/problems/[id]/index.ts'),
    importTsModule('functions/api/problems/[id]/solutions.ts'),
    importTsModule('functions/api/problems/[id]/status.ts'),
    importTsModule('functions/api/[[catchall]].ts'),
  ]);
});

after(() => {
  db.close();
});

async function dispatch(path, options = {}, envOverrides = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const url = `https://commonground.local${path}`;
  const request = new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    body: options.body,
  });

  const pathname = new URL(url).pathname;
  let handler = catchallFn.onRequest;
  let params = {};

  if (pathname === '/api/health' && method === 'GET') {
    handler = healthFn.onRequestGet;
  } else if (pathname === '/api/stats' && method === 'GET') {
    handler = statsFn.onRequestGet;
  } else if (pathname === '/api/sample-data/status' && method === 'GET') {
    handler = sampleStatusFn.onRequestGet;
  } else if (pathname === '/api/sample-data/load' && method === 'POST') {
    handler = sampleLoadFn.onRequestPost;
  } else if (pathname === '/api/sample-data' && method === 'DELETE') {
    handler = sampleDeleteFn.onRequestDelete;
  } else if (pathname === '/api/problems' && method === 'GET') {
    handler = problemsIndexFn.onRequestGet;
  } else if (pathname === '/api/problems' && method === 'POST') {
    handler = problemsIndexFn.onRequestPost;
  } else {
    const solMatch = pathname.match(/^\/api\/problems\/([^/]+)\/solutions$/);
    const statusMatch = pathname.match(/^\/api\/problems\/([^/]+)\/status$/);
    const detailMatch = pathname.match(/^\/api\/problems\/([^/]+)$/);
    if (solMatch && method === 'POST') {
      handler = problemSolutionsFn.onRequestPost;
      params = { id: solMatch[1] };
    } else if (statusMatch && method === 'PATCH') {
      handler = problemStatusFn.onRequestPatch;
      params = { id: statusMatch[1] };
    } else if (detailMatch && method === 'GET') {
      handler = problemDetailFn.onRequestGet;
      params = { id: detailMatch[1] };
    }
  }

  const env = { DB: db, ...envOverrides };
  const context = {
    request,
    env,
    params,
    next: () => handler({ request, env, params }),
  };

  const response = await middleware.onRequest(context);
  const body = response.status === 204 ? null : await response.json();
  return { status: response.status, headers: response.headers, body };
}

describe('CommonGround Pages Functions + D1 API', () => {
  it('starts strictly empty with healthy D1 binding and zeroed impact stats', async () => {
    const health = await dispatch('/api/health');
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { status: 'ok', database: 'd1' });
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');

    const listRes = await dispatch('/api/problems');
    assert.equal(listRes.status, 200);
    assert.deepEqual(listRes.body.problems, []);
    assert.equal(listRes.body.scope, 'real');

    const statsRes = await dispatch('/api/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.totalProblems, 0);
    assert.equal(statsRes.body.totalSolutions, 0);
    assert.equal(statsRes.body.resolutionRate, 0);

    const sampleRes = await dispatch('/api/sample-data/status');
    assert.equal(sampleRes.status, 200);
    assert.equal(sampleRes.body.loaded, false);
    assert.equal(sampleRes.body.sampleProblemCount, 0);
  });

  it('rejects invalid inputs, bad JSON, oversized payloads, invalid query params, and unknown routes', async () => {
    const badProblem = await dispatch('/api/problems', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Hi',
        description: 'Too short',
        category: 'NotARealCategory',
        location: 'A',
      }),
    });
    assert.equal(badProblem.status, 400);
    assert.ok(badProblem.body.fieldErrors.title);
    assert.ok(badProblem.body.fieldErrors.description);
    assert.ok(badProblem.body.fieldErrors.category);
    assert.ok(badProblem.body.fieldErrors.location);

    const badScope = await dispatch('/api/problems?scope=invalid');
    assert.equal(badScope.status, 400);

    const badStatus = await dispatch('/api/problems?status=Archived');
    assert.equal(badStatus.status, 400);

    const badJson = await dispatch('/api/problems', {
      method: 'POST',
      body: '{invalid-json',
    });
    assert.equal(badJson.status, 400);

    const hugeBody = await dispatch('/api/problems', {
      method: 'POST',
      body: JSON.stringify({ title: 'x'.repeat(70 * 1024) }),
    });
    assert.equal(hugeBody.status, 413);

    const unknownRoute = await dispatch('/api/does-not-exist');
    assert.equal(unknownRoute.status, 404);
  });

  it('creates a real problem, validates & stores solutions, tracks status history, and supports CORS', async () => {
    const preflight = await dispatch(
      '/api/problems',
      { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173' } },
      { CORS_ORIGIN: 'http://localhost:5173' }
    );
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const created = await dispatch('/api/problems', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Broken crosswalk button near North Gate',
        description: 'The pedestrian crossing button stays stuck after rain and delays the walk signal.',
        category: 'Safety',
        location: 'North Gate Crosswalk',
        reporterName: 'Sam',
      }),
    });
    assert.equal(created.status, 201);
    const problemId = created.body.problem.id;
    assert.equal(created.body.problem.status, 'New');
    assert.equal(created.body.problem.isSample, false);
    assert.equal(created.body.problem.statusHistory.length, 1);

    // Reject invalid solution
    const badSolution = await dispatch(`/api/problems/${problemId}/solutions`, {
      method: 'POST',
      body: JSON.stringify({ title: 'No', details: 'short' }),
    });
    assert.equal(badSolution.status, 400);
    assert.ok(badSolution.body.fieldErrors.title);
    assert.ok(badSolution.body.fieldErrors.details);

    // Submit valid solution
    const solRes = await dispatch(`/api/problems/${problemId}/solutions`, {
      method: 'POST',
      body: JSON.stringify({
        title: 'Replace with sealed tactile push button',
        details: 'Install a weather-sealed button unit and inspect drainage inside the pole housing.',
        authorName: '',
      }),
    });
    assert.equal(solRes.status, 201);
    assert.equal(solRes.body.problem.solutions.length, 1);
    assert.equal(solRes.body.problem.solutions[0].authorName, 'Anonymous student');

    // Reject invalid status value
    const badStatus = await dispatch(`/api/problems/${problemId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Closed' }),
    });
    assert.equal(badStatus.status, 400);
    assert.ok(badStatus.body.fieldErrors.status);

    // Reject no-op status change without note
    const noopStatus = await dispatch(`/api/problems/${problemId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'New', note: '' }),
    });
    assert.equal(noopStatus.status, 400);
    assert.ok(noopStatus.body.fieldErrors.note);

    // Valid transitions: New -> In Progress -> Resolved
    const inProgress = await dispatch(`/api/problems/${problemId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'In Progress',
        note: 'City transit office opened a repair ticket.',
        changedBy: 'Sam',
      }),
    });
    assert.equal(inProgress.status, 200);
    assert.equal(inProgress.body.problem.status, 'In Progress');

    const resolved = await dispatch(`/api/problems/${problemId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'Resolved',
        note: 'Button replaced and verified working.',
        changedBy: 'Sam',
      }),
    });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.problem.status, 'Resolved');
    assert.equal(resolved.body.problem.statusHistory.length, 3);

    // Verify search & filter
    const filtered = await dispatch('/api/problems?category=Safety&status=Resolved&search=crosswalk');
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.problems.length, 1);
    assert.equal(filtered.body.problems[0].solutionCount, 1);

    // Verify 404 on unknown problem and 400 on invalid ID
    const missing = await dispatch('/api/problems/prob_nonexistent123');
    assert.equal(missing.status, 404);
    const badId = await dispatch('/api/problems/bad');
    assert.equal(badId.status, 400);
  });

  it('keeps sample demo data strictly separated from real submissions and cascades deletes', async () => {
    const load1 = await dispatch('/api/sample-data/load', { method: 'POST' });
    assert.equal(load1.status, 200);
    assert.equal(load1.body.loaded, true);
    assert.ok(load1.body.sampleProblemCount >= 4);

    // Second load is idempotent
    const load2 = await dispatch('/api/sample-data/load', { method: 'POST' });
    assert.equal(load2.status, 200);
    assert.equal(load2.body.loaded, false);
    assert.equal(load2.body.alreadyLoaded, true);

    // Real view still contains ONLY the 1 real submission
    const realList = await dispatch('/api/problems?scope=real');
    assert.equal(realList.body.problems.length, 1);
    assert.equal(realList.body.problems[0].isSample, false);

    const realStats = await dispatch('/api/stats?scope=real');
    assert.equal(realStats.body.totalProblems, 1);
    assert.equal(realStats.body.resolvedCount, 1);
    assert.equal(realStats.body.resolutionRate, 100);
    assert.equal(realStats.body.totalSolutions, 1);

    // Sample view contains ONLY sample records
    const sampleList = await dispatch('/api/problems?scope=sample');
    assert.equal(sampleList.body.problems.length, load1.body.sampleProblemCount);
    assert.ok(sampleList.body.problems.every((p) => p.isSample === true));

    // Clearing sample data deletes sample problems + cascaded solutions without touching real data
    const clearRes = await dispatch('/api/sample-data', { method: 'DELETE' });
    assert.equal(clearRes.status, 200);
    assert.equal(clearRes.body.loaded, false);
    assert.equal(clearRes.body.sampleProblemCount, 0);
    assert.equal(clearRes.body.sampleSolutionCount, 0);
    assert.equal(clearRes.body.realProblemCount, 1);

    const realAfterClear = await dispatch('/api/problems?scope=real');
    assert.equal(realAfterClear.body.problems.length, 1);
  });
});
