export const GITHUB_REPO = '111ad-creater/silicon-note';

export type DataSourceKind =
  | 'raw'
  | 'cdn-main'
  | 'fastly-cdn'
  | 'local'
  | 'fallback';

export interface DynamicDataResult<T> {
  data: T;
  source: DataSourceKind;
  sha?: string;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs: number,
  extraHeaders?: Record<string, string>
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      headers: extraHeaders,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as T;
    return json !== null && json !== undefined ? json : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractUpdatedTimestamp(data: unknown): number {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 0;
  const raw = (data as { updated_at?: unknown }).updated_at;
  if (typeof raw !== 'string') return 0;
  const m = raw.match(/(\d{4})-(\d{2})-(\d{2})(?:[T\s]+(\d{2}):(\d{2}))?/);
  if (!m) return 0;
  const tzMatch = raw.match(/UTC\s*([+-]\d{1,2})(?::?(\d{2}))?/i);
  const offsetMin = tzMatch
    ? Number(tzMatch[1]) * 60 + (Number(tzMatch[1]) >= 0 ? 1 : -1) * Number(tzMatch[2] || 0)
    : 8 * 60;
  return (
    Date.UTC(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3]),
      Number(m[4] || 0),
      Number(m[5] || 0)
    ) -
    offsetMin * 60_000
  );
}

/**
 * Fetch dynamic JSON data without triggering GitHub REST API rate limits (60/hr):
 * Races GitHub Raw, jsDelivr CDN, Fastly jsDelivr CDN, and local snapshot in parallel,
 * picking the freshest payload by updated_at (breaking ties by source priority).
 */
export async function fetchDynamicDataWithSource<T>(
  filename: string,
  fallbackData: T
): Promise<DynamicDataResult<T>> {
  const isUnconfiguredRepo =
    !GITHUB_REPO || GITHUB_REPO.includes('YOUR_GITHUB_USER');

  const ts = Date.now();
  const candidates: Array<{
    kind: DataSourceKind;
    priority: number;
    promise: Promise<T | null>;
  }> = [];

  if (!isUnconfiguredRepo) {
    candidates.push({
      kind: 'raw',
      priority: 4,
      promise: fetchJsonWithTimeout<T>(
        `https://raw.githubusercontent.com/${GITHUB_REPO}/main/public/data/${filename}?t=${ts}`,
        5000
      ),
    });
    candidates.push({
      kind: 'cdn-main',
      priority: 3,
      promise: fetchJsonWithTimeout<T>(
        `https://cdn.jsdelivr.net/gh/${GITHUB_REPO}@main/public/data/${filename}?t=${ts}`,
        5000
      ),
    });
    candidates.push({
      kind: 'fastly-cdn',
      priority: 2,
      promise: fetchJsonWithTimeout<T>(
        `https://fastly.jsdelivr.net/gh/${GITHUB_REPO}@main/public/data/${filename}?t=${ts}`,
        5000
      ),
    });
  }

  candidates.push({
    kind: 'local',
    priority: 1,
    promise: fetchJsonWithTimeout<T>(`/data/${filename}?t=${ts}`, 3500),
  });

  const settled = await Promise.all(
    candidates.map(async (c) => ({
      kind: c.kind,
      priority: c.priority,
      data: await c.promise,
    }))
  );

  const valid = settled.filter(
    (r): r is { kind: DataSourceKind; priority: number; data: T } => r.data !== null
  );
  if (valid.length > 0) {
    valid.sort((a, b) => {
      const tsDiff = extractUpdatedTimestamp(b.data) - extractUpdatedTimestamp(a.data);
      if (tsDiff !== 0) return tsDiff;
      return b.priority - a.priority;
    });
    const best = valid[0];
    console.info(`[DataLoader] Loaded ${filename} from: ${best.kind}`);
    return { data: best.data, source: best.kind };
  }

  console.warn(`[DataLoader] Loaded ${filename} from: fallback`);
  return { data: fallbackData, source: 'fallback' };
}

export async function fetchDynamicData<T>(
  filename: string,
  fallbackData: T
): Promise<T> {
  const res = await fetchDynamicDataWithSource(filename, fallbackData);
  return res.data;
}
