import { ageInDays, DAY_MS } from '../shared/time';
import type { BookmarkRow, HistoryRow } from '../shared/types';
import { isRecommendable } from '../sync/normalize';

export const MIN_AGE_DAYS = 7;
export const IGNORED_COOLDOWN_DAYS = 14;
export const OPENED_COOLDOWN_DAYS = 90;
export const AGE_CAP_DAYS = 365;
export const KEEP_DAYS = 21;

export interface Candidate {
  urlKey: string;
  url: string;
  dateAdded: number;
  /** One ancestor chain per saved copy of this URL. */
  ancestorChains: string[][];
  history?: HistoryRow;
}

export interface EligibilityOptions {
  now: number;
  excludedFolderIds: string[];
  /** Links with any copy inside the Done folder are finished. */
  doneFolderId?: string;
  /** Today's folder: only links saved inside it count. */
  onlyFolderId?: string;
}

export interface SelectOptions extends EligibilityOptions {
  day: string;
  count: number;
  /** Put the oldest never-opened link first. */
  oldestFirst?: boolean;
}

export interface Pick {
  urlKey: string;
  fallback: boolean;
  oldest?: true;
}

export type BookmarkStatus = 'none' | 'opened' | 'snoozed' | 'dismissed';

export function buildCandidates(rows: BookmarkRow[], histories: HistoryRow[]): Candidate[] {
  const historyByKey = new Map(histories.map((h) => [h.urlKey, h]));
  const byKey = new Map<string, Candidate>();
  for (const row of rows) {
    const existing = byKey.get(row.urlKey);
    if (existing) {
      existing.dateAdded = Math.min(existing.dateAdded, row.dateAdded);
      existing.ancestorChains.push(row.ancestorIds);
    } else {
      byKey.set(row.urlKey, {
        urlKey: row.urlKey,
        url: row.url,
        dateAdded: row.dateAdded,
        ancestorChains: [row.ancestorIds],
        history: historyByKey.get(row.urlKey),
      });
    }
  }
  return [...byKey.values()];
}

/** Every rule except age. The fallback may relax age, and nothing else. */
export function isAllowed(c: Candidate, { now, excludedFolderIds, doneFolderId, onlyFolderId }: EligibilityOptions): boolean {
  const h = c.history;
  if (!isRecommendable(c.url)) return false;
  if (h?.dismissedAt !== undefined) return false;
  if (h?.snoozedUntil !== undefined && h.snoozedUntil > now) return false;
  if (h?.lastIgnoredAt !== undefined && now - h.lastIgnoredAt < IGNORED_COOLDOWN_DAYS * DAY_MS) return false;
  if (h?.keepUntil !== undefined) {
    if (h.keepUntil > now) return false;
  } else if (h?.lastOpenedAt !== undefined && now - h.lastOpenedAt < OPENED_COOLDOWN_DAYS * DAY_MS) {
    return false;
  }
  if (doneFolderId && c.ancestorChains.some((chain) => chain.includes(doneFolderId))) return false;
  const excluded = new Set(excludedFolderIds);
  return c.ancestorChains.some(
    (chain) => !chain.some((id) => excluded.has(id)) && (!onlyFolderId || chain.includes(onlyFolderId)),
  );
}

const oldEnough = (c: Candidate, now: number) => ageInDays(c.dateAdded, now) >= MIN_AGE_DAYS;

export function isEligible(c: Candidate, opts: EligibilityOptions): boolean {
  return isAllowed(c, opts) && oldEnough(c, opts.now);
}

export function scoreOf(c: Candidate, now: number): number {
  const age = Math.min(ageInDays(c.dateAdded, now), AGE_CAP_DAYS);
  return age * 0.5 ** (c.history?.ignoredCount ?? 0);
}

function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function selectDaily(items: Candidate[], opts: SelectOptions): Pick[] {
  const tieBreak = (c: Candidate) => hash(`${opts.day}|${c.urlKey}`);
  const allowed = items.filter((c) => isAllowed(c, opts));
  const first = opts.oldestFirst && opts.count > 0 ? oldestUnopened(allowed, opts.now) : undefined;

  const due = allowed
    .filter((c) => c !== first && oldEnough(c, opts.now))
    .map((c) => ({ c, score: scoreOf(c, opts.now), tie: tieBreak(c) }))
    .sort((a, b) => b.score - a.score || a.tie - b.tie)
    .slice(0, opts.count - (first ? 1 : 0))
    .map(({ c }): Pick => ({ urlKey: c.urlKey, fallback: false }));
  if (first) due.unshift({ urlKey: first.urlKey, fallback: false, oldest: true });

  const newer = allowed
    .filter((c) => !oldEnough(c, opts.now))
    .sort((a, b) => a.dateAdded - b.dateAdded || tieBreak(a) - tieBreak(b))
    .slice(0, opts.count - due.length)
    .map((c) => ({ urlKey: c.urlKey, fallback: true }));

  return [...due, ...newer];
}

function oldestUnopened(allowed: Candidate[], now: number): Candidate | undefined {
  let oldest: Candidate | undefined;
  for (const c of allowed) {
    if (c.history?.openedCount || !oldEnough(c, now)) continue;
    if (!oldest || c.dateAdded < oldest.dateAdded) oldest = c;
  }
  return oldest;
}

/** One day a week, chosen from a stable hash of that week's Monday, leads with the oldest unopened save. */
export function isOldestDay(day: string, monday: string): boolean {
  const [y, m, d] = day.split('-').map(Number);
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return hash(`oldest|${monday}`) % 7 === weekday;
}

export function statusOf(h: HistoryRow | undefined, now: number): BookmarkStatus {
  if (h?.dismissedAt !== undefined) return 'dismissed';
  if (h?.snoozedUntil !== undefined && h.snoozedUntil > now) return 'snoozed';
  if (h?.openedCount) return 'opened';
  return 'none';
}
