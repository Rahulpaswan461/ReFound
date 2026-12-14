import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../store/db';
import { DAY_MS, dayKey } from '../shared/time';
import type { DailyRow } from '../shared/types';
import { REVIEW_AFTER_DAYS, REVIEW_AFTER_OPENS, reviewDue } from './stats';

const now = new Date(2026, 5, 30, 9).getTime();

const day = (daysAgo: number, opened: number): DailyRow => ({
  day: dayKey(new Date(now - daysAgo * DAY_MS)),
  slots: Array.from({ length: opened }, (_, i) => ({ urlKey: `https://${daysAgo}-${i}.com`, fallback: false, status: 'opened' as const })),
});

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});

describe('reviewDue', () => {
  it('is false with no history', async () => {
    expect(await reviewDue(now)).toBe(false);
  });

  it('waits for enough opens', async () => {
    await db.daily.bulkPut([day(REVIEW_AFTER_DAYS + 1, REVIEW_AFTER_OPENS - 1)]);
    expect(await reviewDue(now)).toBe(false);
  });

  it('waits until two weeks after the first day with picks', async () => {
    await db.daily.bulkPut([day(REVIEW_AFTER_DAYS - 1, REVIEW_AFTER_OPENS)]);
    expect(await reviewDue(now)).toBe(false);
  });

  it('is due after enough opens over two weeks', async () => {
    await db.daily.bulkPut([day(REVIEW_AFTER_DAYS, 4), day(3, 6)]);
    expect(await reviewDue(now)).toBe(true);
  });
});
