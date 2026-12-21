import {
  CATEGORIES,
  STATUSES,
  type Category,
  type DataScope,
  type ProblemStatus,
} from './constants';
import { SAMPLE_PROBLEMS } from './sampleData';
import type {
  ProblemDetailRecord,
  ProblemSummaryRecord,
  SampleStatusResult,
  SolutionRecord,
  StatsResult,
  StatusHistoryRecord,
} from './types';
import type {
  ListQuery,
  ValidProblemInput,
  ValidSolutionInput,
  ValidStatusUpdateInput,
} from './validation';

interface ProblemRow {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  status: string;
  reporter_name: string;
  is_sample: number;
  created_at: string;
  updated_at: string;
  solution_count: number;
}

interface SolutionRow {
  id: string;
  problem_id: string;
  title: string;
  details: string;
  author_name: string;
  is_sample: number;
  created_at: string;
}

interface StatusHistoryRow {
  id: string;
  problem_id: string;
  from_status: string | null;
  to_status: string;
  note: string;
  changed_by: string;
  is_sample: number;
  created_at: string;
}

interface CountRow {
  count: number;
}

interface StatusCountRow {
  status: string;
  count: number;
}

interface CategoryCountRow {
  category: string;
  total: number;
  resolved: number;
}

function scopeToFlag(scope: DataScope): 0 | 1 {
  return scope === 'sample' ? 1 : 0;
}

function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

function mapProblemSummary(row: ProblemRow): ProblemSummaryRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as Category,
    location: row.location,
    status: row.status as ProblemStatus,
    reporterName: row.reporter_name,
    isSample: row.is_sample === 1,
    solutionCount: Number(row.solution_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listProblems(
  db: D1Database,
  query: ListQuery
): Promise<ProblemSummaryRecord[]> {
  const conditions = ['p.is_sample = ?'];
  const params: Array<string | number> = [scopeToFlag(query.scope)];

  if (query.category) {
    conditions.push('p.category = ?');
    params.push(query.category);
  }

  if (query.status) {
    conditions.push('p.status = ?');
    params.push(query.status);
  }

  if (query.search) {
    const pattern = `%${query.search.toLowerCase()}%`;
    conditions.push(
      '(LOWER(p.title) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.location) LIKE ? OR LOWER(p.category) LIKE ?)'
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  let orderBy = 'p.created_at DESC';
  if (query.sort === 'most_solutions') {
    orderBy = 'solution_count DESC, p.updated_at DESC';
  } else if (query.sort === 'recently_updated') {
    orderBy = 'p.updated_at DESC, p.created_at DESC';
  }

  const sql = `
    SELECT
      p.id,
      p.title,
      p.description,
      p.category,
      p.location,
      p.status,
      p.reporter_name,
      p.is_sample,
      p.created_at,
      p.updated_at,
      COUNT(s.id) AS solution_count
    FROM problems p
    LEFT JOIN solutions s ON s.problem_id = p.id
    WHERE ${conditions.join(' AND ')}
    GROUP BY p.id
    ORDER BY ${orderBy}
  `;

  const { results } = await db.prepare(sql).bind(...params).all<ProblemRow>();
  return (results ?? []).map(mapProblemSummary);
}

export async function getProblemById(
  db: D1Database,
  id: string
): Promise<ProblemDetailRecord | null> {
  const row = await db
    .prepare(
      `
      SELECT
        p.id,
        p.title,
        p.description,
        p.category,
        p.location,
        p.status,
        p.reporter_name,
        p.is_sample,
        p.created_at,
        p.updated_at,
        (SELECT COUNT(*) FROM solutions s WHERE s.problem_id = p.id) AS solution_count
      FROM problems p
      WHERE p.id = ?
      `
    )
    .bind(id)
    .first<ProblemRow>();

  if (!row) return null;

  const [solutionsResult, historyResult] = await db.batch([
    db
      .prepare(
        `
        SELECT id, problem_id, title, details, author_name, is_sample, created_at
        FROM solutions
        WHERE problem_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(id),
    db
      .prepare(
        `
        SELECT id, problem_id, from_status, to_status, note, changed_by, is_sample, created_at
        FROM status_history
        WHERE problem_id = ?
        ORDER BY created_at ASC
        `
      )
      .bind(id),
  ]);

  const solutions: SolutionRecord[] = ((solutionsResult.results ?? []) as SolutionRow[]).map((s) => ({
    id: s.id,
    problemId: s.problem_id,
    title: s.title,
    details: s.details,
    authorName: s.author_name,
    isSample: s.is_sample === 1,
    createdAt: s.created_at,
  }));

  const statusHistory: StatusHistoryRecord[] = (
    (historyResult.results ?? []) as StatusHistoryRow[]
  ).map((h) => ({
    id: h.id,
    problemId: h.problem_id,
    fromStatus: h.from_status as ProblemStatus | null,
    toStatus: h.to_status as ProblemStatus,
    note: h.note,
    changedBy: h.changed_by,
    isSample: h.is_sample === 1,
    createdAt: h.created_at,
  }));

  return {
    ...mapProblemSummary(row),
    solutions,
    statusHistory,
  };
}

export async function getProblemStatusRow(
  db: D1Database,
  id: string
): Promise<{ id: string; status: ProblemStatus; is_sample: number } | null> {
  const row = await db
    .prepare('SELECT id, status, is_sample FROM problems WHERE id = ?')
    .bind(id)
    .first<{ id: string; status: string; is_sample: number }>();

  if (!row) return null;
  return {
    id: row.id,
    status: row.status as ProblemStatus,
    is_sample: row.is_sample,
  };
}

export async function createProblem(
  db: D1Database,
  input: ValidProblemInput
): Promise<ProblemDetailRecord> {
  const id = generateId('prob');
  const historyId = generateId('hist');
  const now = new Date().toISOString();

  await db.batch([
    db
      .prepare(
        `
        INSERT INTO problems (id, title, description, category, location, status, reporter_name, is_sample, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'New', ?, 0, ?, ?)
        `
      )
      .bind(id, input.title, input.description, input.category, input.location, input.reporterName, now, now),
    db
      .prepare(
        `
        INSERT INTO status_history (id, problem_id, from_status, to_status, note, changed_by, is_sample, created_at)
        VALUES (?, ?, NULL, 'New', 'Problem reported.', ?, 0, ?)
        `
      )
      .bind(historyId, id, input.reporterName, now),
  ]);

  const created = await getProblemById(db, id);
  if (!created) {
    throw new Error('Failed to load newly created problem.');
  }
  return created;
}

export async function addSolution(
  db: D1Database,
  existing: { id: string; is_sample: number },
  input: ValidSolutionInput
): Promise<ProblemDetailRecord | null> {
  const solutionId = generateId('sol');
  const now = new Date().toISOString();

  await db.batch([
    db
      .prepare(
        `
        INSERT INTO solutions (id, problem_id, title, details, author_name, is_sample, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(solutionId, existing.id, input.title, input.details, input.authorName, existing.is_sample, now),
    db.prepare('UPDATE problems SET updated_at = ? WHERE id = ?').bind(now, existing.id),
  ]);

  return getProblemById(db, existing.id);
}

export async function updateProblemStatus(
  db: D1Database,
  existing: { id: string; status: ProblemStatus; is_sample: number },
  input: ValidStatusUpdateInput
): Promise<ProblemDetailRecord | null> {
  const historyId = generateId('hist');
  const now = new Date().toISOString();
  const effectiveNote =
    input.note ||
    (existing.status === input.status
      ? 'Progress update logged.'
      : `Status moved from ${existing.status} to ${input.status}.`);

  await db.batch([
    db
      .prepare('UPDATE problems SET status = ?, updated_at = ? WHERE id = ?')
      .bind(input.status, now, existing.id),
    db
      .prepare(
        `
        INSERT INTO status_history (id, problem_id, from_status, to_status, note, changed_by, is_sample, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        historyId,
        existing.id,
        existing.status,
        input.status,
        effectiveNote,
        input.changedBy,
        existing.is_sample,
        now
      ),
  ]);

  return getProblemById(db, existing.id);
}

export async function getStats(db: D1Database, scope: DataScope = 'real'): Promise<StatsResult> {
  const flag = scopeToFlag(scope);

  const [statusRes, totalSolutionsRes, problemsWithSolutionsRes, categoryRes] = await db.batch([
    db
      .prepare('SELECT status, COUNT(*) AS count FROM problems WHERE is_sample = ? GROUP BY status')
      .bind(flag),
    db.prepare('SELECT COUNT(*) AS count FROM solutions WHERE is_sample = ?').bind(flag),
    db
      .prepare(
        `
        SELECT COUNT(DISTINCT p.id) AS count
        FROM problems p
        INNER JOIN solutions s ON s.problem_id = p.id
        WHERE p.is_sample = ?
        `
      )
      .bind(flag),
    db
      .prepare(
        `
        SELECT
          category,
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
        FROM problems
        WHERE is_sample = ?
        GROUP BY category
        `
      )
      .bind(flag),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<
    ProblemStatus,
    number
  >;
  for (const row of (statusRes.results ?? []) as StatusCountRow[]) {
    if ((STATUSES as readonly string[]).includes(row.status)) {
      byStatus[row.status as ProblemStatus] = Number(row.count);
    }
  }

  const totalProblems = STATUSES.reduce((sum, status) => sum + byStatus[status], 0);
  const totalSolutions = Number(((totalSolutionsRes.results ?? [])[0] as CountRow | undefined)?.count ?? 0);
  const problemsWithSolutions = Number(
    ((problemsWithSolutionsRes.results ?? [])[0] as CountRow | undefined)?.count ?? 0
  );

  const categoryMap = new Map(
    ((categoryRes.results ?? []) as CategoryCountRow[]).map((row) => [row.category, row])
  );
  const byCategory = CATEGORIES.map((category) => {
    const entry = categoryMap.get(category);
    return {
      category,
      total: entry ? Number(entry.total) : 0,
      resolved: entry ? Number(entry.resolved) : 0,
    };
  });

  const resolutionRate = totalProblems === 0 ? 0 : Math.round((byStatus.Resolved / totalProblems) * 100);

  return {
    scope,
    totalProblems,
    newCount: byStatus.New,
    inProgressCount: byStatus['In Progress'],
    resolvedCount: byStatus.Resolved,
    totalSolutions,
    problemsWithSolutions,
    resolutionRate,
    byStatus,
    byCategory,
  };
}

export async function getSampleStatus(db: D1Database): Promise<SampleStatusResult> {
  const [sampleProblemsRes, sampleSolutionsRes, realProblemsRes] = await db.batch([
    db.prepare('SELECT COUNT(*) AS count FROM problems WHERE is_sample = 1'),
    db.prepare('SELECT COUNT(*) AS count FROM solutions WHERE is_sample = 1'),
    db.prepare('SELECT COUNT(*) AS count FROM problems WHERE is_sample = 0'),
  ]);

  const sampleProblemCount = Number(((sampleProblemsRes.results ?? [])[0] as CountRow | undefined)?.count ?? 0);
  const sampleSolutionCount = Number(
    ((sampleSolutionsRes.results ?? [])[0] as CountRow | undefined)?.count ?? 0
  );
  const realProblemCount = Number(((realProblemsRes.results ?? [])[0] as CountRow | undefined)?.count ?? 0);

  return {
    loaded: sampleProblemCount > 0,
    sampleProblemCount,
    sampleSolutionCount,
    realProblemCount,
  };
}

export async function loadSampleData(
  db: D1Database
): Promise<SampleStatusResult & { alreadyLoaded: boolean }> {
  const current = await getSampleStatus(db);
  if (current.loaded) {
    return { ...current, loaded: false, alreadyLoaded: true };
  }

  const nowMs = Date.now();
  const isoHoursAgo = (hours: number) => new Date(nowMs - hours * 3600 * 1000).toISOString();

  const statements: D1PreparedStatement[] = [];

  for (const item of SAMPLE_PROBLEMS) {
    const createdAt = isoHoursAgo(item.hoursAgo);
    const latestHistoryHours = item.history.reduce(
      (min, entry) => Math.min(min, entry.hoursAgo),
      item.hoursAgo
    );
    const latestSolutionHours = item.solutions.reduce(
      (min, entry) => Math.min(min, entry.hoursAgo),
      item.hoursAgo
    );
    const updatedAt = isoHoursAgo(Math.min(latestHistoryHours, latestSolutionHours));

    statements.push(
      db
        .prepare(
          `
          INSERT OR IGNORE INTO problems (id, title, description, category, location, status, reporter_name, is_sample, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
          `
        )
        .bind(
          item.id,
          item.title,
          item.description,
          item.category,
          item.location,
          item.status,
          item.reporterName,
          createdAt,
          updatedAt
        )
    );

    for (const sol of item.solutions) {
      statements.push(
        db
          .prepare(
            `
            INSERT OR IGNORE INTO solutions (id, problem_id, title, details, author_name, is_sample, created_at)
            VALUES (?, ?, ?, ?, ?, 1, ?)
            `
          )
          .bind(sol.id, item.id, sol.title, sol.details, sol.authorName, isoHoursAgo(sol.hoursAgo))
      );
    }

    for (let i = 0; i < item.history.length; i += 1) {
      const hist = item.history[i];
      statements.push(
        db
          .prepare(
            `
            INSERT OR IGNORE INTO status_history (id, problem_id, from_status, to_status, note, changed_by, is_sample, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?)
            `
          )
          .bind(
            `${item.id}_hist_${i}`,
            item.id,
            hist.fromStatus,
            hist.toStatus,
            hist.note,
            hist.changedBy,
            isoHoursAgo(hist.hoursAgo)
          )
      );
    }
  }

  await db.batch(statements);

  const next = await getSampleStatus(db);
  return { ...next, loaded: true, alreadyLoaded: false };
}

export async function clearSampleData(
  db: D1Database
): Promise<SampleStatusResult & { deletedProblems: number }> {
  const result = await db.prepare('DELETE FROM problems WHERE is_sample = 1').run();
  const deletedProblems = Number(result.meta?.changes ?? 0);
  const next = await getSampleStatus(db);
  return { ...next, deletedProblems };
}
