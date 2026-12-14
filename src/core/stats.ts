import { DAY_MS, fromDayKey } from '../shared/time';
import { db } from '../store/db';

export interface Stats {
  resurfaced: number;
  opened: number;
  openRate: number;
  snoozed: number;
  dismissed: number;
  daysActive: number;
}

export async function getStats(): Promise<Stats> {
  const days = await db.daily.toArray();
  const slots = days.flatMap((d) => d.slots);
  const count = (status: string) => slots.filter((s) => s.status === status).length;
  const opened = count('opened');
  return {
    resurfaced: slots.length,
    opened,
    openRate: slots.length ? Math.round((opened / slots.length) * 100) : 0,
    snoozed: count('snoozed'),
    dismissed: count('dismissed'),
    daysActive: days.length,
  };
}

/** Picks opened before ReFound asks, once, for a store review. */
export const REVIEW_AFTER_OPENS = 10;
/** Days since the first day with picks before that ask. */
export const REVIEW_AFTER_DAYS = 14;

/**
 * True once someone has clearly found ReFound useful: enough picks opened over two weeks.
 * The caller also checks the `reviewSeen` setting, so the line shows at most once.
 */
export async function reviewDue(now = Date.now()): Promise<boolean> {
  const days = await db.daily.toArray();
  if (!days.length) return false;
  const first = days.reduce((a, b) => (a.day < b.day ? a : b)).day;
  if (now - fromDayKey(first).getTime() < REVIEW_AFTER_DAYS * DAY_MS) return false;
  const opened = days.flatMap((d) => d.slots).filter((s) => s.status === 'opened').length;
  return opened >= REVIEW_AFTER_OPENS;
}
