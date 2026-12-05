import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../store/db';
import { getSettings, saveSettings } from '../store/settings';
import { DAY_MS, dayKey } from '../shared/time';
import type { BookmarkRow } from '../shared/types';
import { closeFollowUp, keepForLater, openBookmark, putBack, snooze } from './actions';
import {
  MAX_EXTRAS, addExtraPick, closeWeeklyRecap, ensureToday, folderPickCounts, pendingFollowUp, setTodayFolder, weeklyRecap,
} from './daily';

// Wednesday, June 3 2026.
const wed = new Date(2026, 5, 3, 9);
const thu = new Date(2026, 5, 4, 9);

const row = (id: string, ageDays: number, folder = '1'): BookmarkRow => ({
  id,
  url: `https://${id}.com`,
  urlKey: `https://${id}.com`,
  title: id,
  dateAdded: wed.getTime() - ageDays * DAY_MS,
  folderId: folder,
  ancestorIds: ['0', folder],
  folderPath: folder === '1' ? 'Bookmarks bar' : 'Reading',
});

const keys = (r: { slots: { urlKey: string }[] } | null | undefined) => r?.slots.map((s) => s.urlKey) ?? [];

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  await saveSettings({
    setupComplete: true, showRecommendations: true, dailyCount: 2, excludedFolderIds: [],
    doneFolderId: undefined, weeklySeen: undefined, weeklyRecap: true,
  });
  await db.bookmarks.bulkPut([row('a', 300), row('b', 200), row('c', 100), row('d', 50, '5'), row('e', 40, '5')]);
});

describe('Show me another', () => {
  it('adds a new link that is not already in today', async () => {
    const today = await ensureToday(wed);
    expect(await addExtraPick(wed)).toBe('added');
    const after = await db.daily.get(dayKey(wed));
    expect(after!.slots).toHaveLength(3);
    expect(keys(today)).not.toContain(after!.slots[2].urlKey);
    expect(after!.slots[2].extra).toBe(true);
  });

  it('stops when nothing is left', async () => {
    await ensureToday(wed);
    await setTodayFolder('5', wed);
    expect(await addExtraPick(wed)).toBe('empty');
  });

  it(`stops after ${MAX_EXTRAS} extras`, async () => {
    await db.bookmarks.bulkPut(Array.from({ length: 20 }, (_, i) => row(`x${i}`, 30 + i)));
    await ensureToday(wed);
    expect(MAX_EXTRAS).toBe(3);
    for (let i = 0; i < MAX_EXTRAS; i++) expect(await addExtraPick(wed)).toBe('added');
    expect(await addExtraPick(wed)).toBe('limit');
  });

  it("doesn't count untouched extras as ignored the next day", async () => {
    await ensureToday(wed);
    await addExtraPick(wed);
    const extra = (await db.daily.get(dayKey(wed)))!.slots[2].urlKey;
    await ensureToday(thu);
    expect((await db.history.get(extra))!.ignoredCount).toBe(0);
    expect((await db.history.get('https://a.com'))!.ignoredCount).toBe(1);
  });
});

describe('folder for today', () => {
  it('replaces untouched picks with picks from the folder and keeps acted ones', async () => {
    await ensureToday(wed);
    await openBookmark('https://a.com', wed);
    await setTodayFolder('5', wed);
    const today = await db.daily.get(dayKey(wed));
    expect(keys(today)).toEqual(['https://a.com', 'https://d.com']);
    expect(today!.folderId).toBe('5');
  });

  it('extras come from the same folder', async () => {
    await ensureToday(wed);
    await setTodayFolder('5', wed);
    await addExtraPick(wed);
    expect(keys(await db.daily.get(dayKey(wed)))).toEqual(['https://d.com', 'https://e.com']);
  });

  it('counts what each folder can offer', async () => {
    await ensureToday(wed);
    const counts = await folderPickCounts(wed);
    expect(counts.get('5')).toBe(2);
    expect(counts.get('1')).toBe(3);
    await openBookmark('https://a.com', wed);
    expect((await folderPickCounts(wed)).get('1')).toBe(2);
  });

  it('going back to all folders refills the day', async () => {
    await ensureToday(wed);
    await setTodayFolder('1', wed);
    await setTodayFolder(null, wed);
    expect(await db.daily.get(dayKey(wed)).then((r) => r!.slots.length)).toBe(2);
  });

  it('goes back to all folders the next day', async () => {
    await ensureToday(wed);
    await setTodayFolder('5', wed);
    expect((await ensureToday(thu))!.folderId).toBeUndefined();
  });
});

describe('Done folder rule', () => {
  it('never picks links inside the Done folder, and picks them again once moved out', async () => {
    await saveSettings({ doneFolderId: '9' });
    await db.bookmarks.put({ ...row('a', 300), ancestorIds: ['0', '2', '9'] });
    expect(keys(await ensureToday(wed))).not.toContain('https://a.com');
    await db.bookmarks.put(row('a', 300));
    expect(keys(await ensureToday(new Date(2026, 5, 20, 9)))).toContain('https://a.com');
  });
});

describe('follow-up after opening', () => {
  it('offers the latest opened pick from today or yesterday', async () => {
    await ensureToday(wed);
    await openBookmark('https://a.com', wed);
    await openBookmark('https://b.com', new Date(wed.getTime() + 60_000));
    expect((await pendingFollowUp(thu))!.urlKey).toBe('https://b.com');
    expect(await pendingFollowUp(new Date(2026, 5, 5, 9))).toBeNull();
  });

  it('moves on once answered, and asks again after a new open', async () => {
    await ensureToday(wed);
    await openBookmark('https://a.com', wed);
    await closeFollowUp('https://a.com', wed);
    expect(await pendingFollowUp(wed)).toBeNull();
    await openBookmark('https://a.com', new Date(wed.getTime() + 60_000));
    expect((await pendingFollowUp(wed))!.urlKey).toBe('https://a.com');
  });

  it('keep brings a link back after 21 days instead of 90', async () => {
    await ensureToday(wed);
    await openBookmark('https://a.com', wed);
    await keepForLater('https://a.com', wed);
    expect(await pendingFollowUp(wed)).toBeNull();
    const h = (await db.history.get('https://a.com'))!;
    expect(h.keepUntil).toBe(wed.getTime() + 21 * DAY_MS);
    await saveSettings({ dailyCount: 5 });
    expect(keys(await ensureToday(new Date(2026, 5, 23, 9)))).not.toContain('https://a.com');
    expect(keys(await ensureToday(new Date(2026, 5, 25, 9)))).toContain('https://a.com');
  });

  it('undo puts history and the slot back', async () => {
    await ensureToday(wed);
    const before = await db.history.get('https://a.com');
    const previous = await snooze('https://a.com', thu.getTime(), wed);
    await putBack('https://a.com', previous, 'snoozed', wed);
    expect(await db.history.get('https://a.com')).toEqual(before);
    expect((await db.daily.get(dayKey(wed)))!.slots[0].status).toBe('active');
  });
});

describe('weekly recap', () => {
  it("shows last week's numbers this week until closed", async () => {
    await ensureToday(wed);
    await openBookmark('https://a.com', wed);
    await db.history.update('https://b.com', { doneAt: wed.getTime() });
    const monday = new Date(2026, 5, 8, 9);
    expect(await weeklyRecap(wed)).toBeNull();
    expect(await weeklyRecap(monday)).toEqual({ week: '2026-06-08', revisited: 1, finished: 1 });
    await closeWeeklyRecap(new Date(2026, 5, 10, 9));
    expect(await weeklyRecap(new Date(2026, 5, 12, 9))).toBeNull();
    expect((await getSettings()).weeklySeen).toBe('2026-06-08');
  });

  it('says nothing for an empty week or when turned off', async () => {
    await ensureToday(wed);
    expect(await weeklyRecap(new Date(2026, 5, 8, 9))).toBeNull();
    await openBookmark('https://a.com', wed);
    await saveSettings({ weeklyRecap: false });
    expect(await weeklyRecap(new Date(2026, 5, 8, 9))).toBeNull();
  });
});
