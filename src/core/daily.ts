import { buildCandidates, isAllowed, isOldestDay, selectDaily, type Pick } from '../recommend/select';
import { dayKey, fromDayKey, mondayKey, startOfDay } from '../shared/time';
import type { DailyRow, DailySlot, HistoryRow, Settings } from '../shared/types';
import { db } from '../store/db';
import { getSettings, saveSettings } from '../store/settings';

/** "Show me another" stops after this many extra picks in a day. */
export const MAX_EXTRAS = 3;

/** What "Show me another" did: added one, hit the day's limit, or found nothing left. */
export type ExtraResult = 'added' | 'limit' | 'empty';

export interface PickView {
  urlKey: string;
  url: string;
  title: string;
  dateAdded: number;
  fallback: boolean;
  oldest?: boolean;
  extra?: boolean;
}

const startOfKey = (day: string) => fromDayKey(day).getTime();

const emptyHistory = (urlKey: string): HistoryRow => ({
  urlKey, timesShown: 0, ignoredCount: 0, openedCount: 0, snoozedCount: 0,
});

/** Picks left untouched on the most recent day count as ignored, once. */
async function settlePreviousDay(today: string): Promise<void> {
  const previous = await db.daily.where('day').below(today).last();
  if (!previous) return;
  for (const slot of previous.slots) {
    if (slot.status !== 'active' || slot.extra) continue;
    const h = (await db.history.get(slot.urlKey)) ?? emptyHistory(slot.urlKey);
    await db.history.put({
      ...h,
      ignoredCount: h.ignoredCount + 1,
      lastIgnoredAt: startOfKey(previous.day),
    });
  }
}

/** Returns today's saved picks, selecting them if this is the day's first tab. */
export async function ensureToday(now = new Date()): Promise<DailyRow | null> {
  const settings = await getSettings();
  const day = dayKey(now);
  if (!settings.setupComplete) return null;
  const saved = await db.daily.get(day);
  if (saved?.slots.length) return saved;
  if (!settings.showRecommendations) return saved ?? null;

  return db.transaction('rw', db.bookmarks, db.history, db.daily, async () => {
    const raced = await db.daily.get(day);
    if (raced?.slots.length) return raced;

    // An empty day stays open, so restoring a folder or saving a page gives picks at once.
    if (!raced) await settlePreviousDay(day);
    const candidates = buildCandidates(await db.bookmarks.toArray(), await db.history.toArray());
    const picks = selectDaily(candidates, {
      ...ruleOptions(settings, now),
      day,
      count: settings.dailyCount,
      oldestFirst: isOldestDay(day, mondayKey(now)),
    });

    const row: DailyRow = { day, slots: picks.map(toSlot) };
    await markShown(picks, now);
    await db.daily.put(row);
    return row;
  });
}

const ruleOptions = (settings: Settings, now: Date) => ({
  now: now.getTime(),
  excludedFolderIds: settings.excludedFolderIds,
  doneFolderId: settings.doneFolderId,
});

function toSlot(p: Pick): DailySlot {
  const slot: DailySlot = { urlKey: p.urlKey, fallback: p.fallback, status: 'active' };
  if (p.oldest) slot.oldest = true;
  return slot;
}

async function markShown(picks: Pick[], now: Date): Promise<void> {
  for (const { urlKey } of picks) {
    const h = (await db.history.get(urlKey)) ?? emptyHistory(urlKey);
    await db.history.put({ ...h, timesShown: h.timesShown + 1, lastShownAt: now.getTime() });
  }
}

/** Candidates that aren't already in today's row. */
async function freshCandidates(row: DailyRow) {
  const taken = new Set(row.slots.map((s) => s.urlKey));
  const all = buildCandidates(await db.bookmarks.toArray(), await db.history.toArray());
  return all.filter((c) => !taken.has(c.urlKey));
}

export const extrasUsed = (row: DailyRow | null | undefined) => row?.slots.filter((s) => s.extra).length ?? 0;

/** Adds one more pick for today, unless the day's extras are used up or nothing is left. */
export async function addExtraPick(now = new Date()): Promise<ExtraResult> {
  const settings = await getSettings();
  return db.transaction('rw', db.bookmarks, db.history, db.daily, async () => {
    const row = await db.daily.get(dayKey(now));
    if (!row) return 'empty';
    if (extrasUsed(row) >= MAX_EXTRAS) return 'limit';
    const [pick] = selectDaily(await freshCandidates(row), {
      ...ruleOptions(settings, now),
      onlyFolderId: row.folderId,
      day: dayKey(now),
      count: 1,
    });
    if (!pick) return 'empty';
    row.slots.push({ ...toSlot(pick), extra: true });
    await markShown([pick], now);
    await db.daily.put(row);
    return 'added';
  });
}

/** Today's picks from one folder (or all again with null). Picks already acted on stay. */
export async function setTodayFolder(folderId: string | null, now = new Date()): Promise<void> {
  const settings = await getSettings();
  await db.transaction('rw', db.bookmarks, db.history, db.daily, async () => {
    const row = await db.daily.get(dayKey(now));
    if (!row) return;
    const untouched = row.slots.filter((s) => s.status === 'active');
    const kept: DailyRow = { ...row, slots: row.slots.filter((s) => s.status !== 'active') };
    const picks = selectDaily(await freshCandidates(kept), {
      ...ruleOptions(settings, now),
      onlyFolderId: folderId ?? undefined,
      day: dayKey(now),
      // Refill to the day's usual number, so a small folder doesn't shrink the day for good.
      count: Math.max(1, untouched.length, settings.dailyCount - kept.slots.filter((s) => !s.extra).length),
    });
    const next: DailyRow = { day: row.day, slots: [...kept.slots, ...picks.map(toSlot)] };
    if (folderId) next.folderId = folderId;
    await markShown(picks.filter((p) => !untouched.some((s) => s.urlKey === p.urlKey)), now);
    await db.daily.put(next);
  });
}

/** How many links each folder could offer today, counting every folder above a bookmark. */
export async function folderPickCounts(now = new Date()): Promise<Map<string, number>> {
  const settings = await getSettings();
  const today = await db.daily.get(dayKey(now));
  // Untouched picks are swapped out when a folder is chosen, so they still count as on offer.
  const row = { day: dayKey(now), slots: today?.slots.filter((s) => s.status !== 'active') ?? [] };
  const opts = ruleOptions(settings, now);
  const excluded = new Set(settings.excludedFolderIds);
  const counts = new Map<string, number>();
  for (const c of await freshCandidates(row)) {
    if (!isAllowed(c, opts)) continue;
    const folders = new Set(c.ancestorChains.filter((chain) => !chain.some((id) => excluded.has(id))).flat());
    for (const id of folders) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

async function viewOf(urlKey: string, slot?: DailySlot): Promise<PickView | null> {
  const copies = await db.bookmarks.where('urlKey').equals(urlKey).toArray();
  if (!copies.length) return null;
  const oldest = copies.reduce((a, b) => (b.dateAdded < a.dateAdded ? b : a));
  return {
    urlKey,
    url: oldest.url,
    title: oldest.title,
    dateAdded: oldest.dateAdded,
    fallback: slot?.fallback ?? false,
    oldest: slot?.oldest ?? false,
    extra: slot?.extra ?? false,
  };
}

/** The latest pick opened today or yesterday that hasn't been kept, finished or closed. */
export async function pendingFollowUp(now = new Date()): Promise<PickView | null> {
  const settings = await getSettings();
  const since = startOfDay(now, -1);
  const rows = await db.daily.where('day').between(dayKey(new Date(since)), dayKey(now), true, true).toArray();
  const opened = new Set(rows.flatMap((r) => r.slots.filter((s) => s.status === 'opened').map((s) => s.urlKey)));
  let latest: HistoryRow | undefined;
  for (const urlKey of opened) {
    const h = await db.history.get(urlKey);
    if (!h?.lastOpenedAt || h.lastOpenedAt < since) continue;
    if (h.followUpAt !== undefined && h.followUpAt >= h.lastOpenedAt) continue;
    if (!latest || h.lastOpenedAt > latest.lastOpenedAt!) latest = h;
  }
  if (!latest) return null;
  const copies = await db.bookmarks.where('urlKey').equals(latest.urlKey).toArray();
  if (settings.doneFolderId && copies.some((c) => c.ancestorIds.includes(settings.doneFolderId!))) return null;
  return viewOf(latest.urlKey);
}

export interface WeeklyRecap {
  week: string;
  revisited: number;
  finished: number;
}

/** Last week's numbers, shown through this week until closed. Null when there's nothing to say. */
export async function weeklyRecap(now = new Date()): Promise<WeeklyRecap | null> {
  const settings = await getSettings();
  const week = mondayKey(now);
  if (!settings.setupComplete || !settings.weeklyRecap || settings.weeklySeen === week) return null;
  const end = fromDayKey(week);
  const start = new Date(startOfDay(end, -7));
  const rows = await db.daily.where('day').between(dayKey(start), week, true, false).toArray();
  const revisited = new Set(rows.flatMap((r) => r.slots.filter((s) => s.status === 'opened').map((s) => s.urlKey))).size;
  const finished = await db.history
    .filter((h) => h.doneAt !== undefined && h.doneAt >= start.getTime() && h.doneAt < end.getTime())
    .count();
  return revisited || finished ? { week, revisited, finished } : null;
}

export async function closeWeeklyRecap(now = new Date()): Promise<void> {
  await saveSettings({ weeklySeen: mondayKey(now) });
}

/** The entry point for a tab: catches up with Chrome before the day's selection. */
export async function prepareToday(sync: () => Promise<void>, now = new Date()): Promise<DailyRow | null> {
  const saved = await db.daily.get(dayKey(now));
  if (saved?.slots.length) return saved;
  await sync().catch((error) => console.warn('ReFound: bookmark sync failed', error));
  return ensureToday(now);
}

export async function activePicks(row: DailyRow): Promise<PickView[]> {
  const views: PickView[] = [];
  for (const slot of row.slots) {
    if (slot.status !== 'active') continue;
    const view = await viewOf(slot.urlKey, slot);
    if (view) views.push(view);
  }
  return views;
}
