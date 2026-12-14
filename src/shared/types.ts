export interface BookmarkRow {
  id: string;
  url: string;
  urlKey: string;
  title: string;
  dateAdded: number;
  folderId: string;
  /** Folder IDs from the tree root down to the direct parent. */
  ancestorIds: string[];
  folderPath: string;
}

export interface HistoryRow {
  urlKey: string;
  timesShown: number;
  lastShownAt?: number;
  ignoredCount: number;
  lastIgnoredAt?: number;
  openedCount: number;
  lastOpenedAt?: number;
  snoozedCount: number;
  snoozedUntil?: number;
  dismissedAt?: number;
  /** After "Keep for later", the link may return from this time instead of after the opened cooldown. */
  keepUntil?: number;
  /** When the person answered or closed the follow-up for their latest open. */
  followUpAt?: number;
  /** When the person chose "Done with it". */
  doneAt?: number;
  /** Where each copy lived before it moved to the Done folder, for undo and "Move back". */
  doneFrom?: DoneOrigin[];
}

export interface DoneOrigin {
  bookmarkId: string;
  parentId: string;
  index: number;
}

export type SlotStatus = 'active' | 'paused' | 'opened' | 'snoozed' | 'dismissed';

export interface DailySlot {
  urlKey: string;
  status: SlotStatus;
  fallback: boolean;
  /** Added with "Show me another". Left untouched, it doesn't count as ignored. */
  extra?: true;
  /** The week's oldest unopened save. */
  oldest?: true;
}

export interface DailyRow {
  day: string;
  slots: DailySlot[];
  /** Today's picks come from this folder only. */
  folderId?: string;
}

export interface WallpaperRow {
  id: string;
  name: string;
  blob: Blob;
  addedAt: number;
}

export type SnoozeOption = 'tomorrow' | '3days' | 'nextWeek';

export interface Settings {
  setupComplete: boolean;
  showRecommendations: boolean;
  /** Once a pick has been acted on today, later tabs shrink the rest to a one-line reminder. */
  quietAfterFirst: boolean;
  dailyCount: number;
  defaultSnooze: SnoozeOption;
  excludedFolderIds: string[];
  backgroundMode: 'fixed' | 'random';
  /** Reference such as `solid:pine`, `gradient:dusk`, `image:tide`, `upload:<id>`. */
  background: string;
  /** Backgrounds in random rotation. Empty means all of them. */
  randomPool: string[];
  /** Darkens image backgrounds, 0 to 70. */
  backgroundDim: number;
  /** A one-line recap of last week on the new tab. */
  weeklyRecap: boolean;
  /** Chrome ID of the "ReFound – Done" folder, once created. */
  doneFolderId?: string;
  /** Monday (day key) of the week whose recap was closed. */
  weeklySeen?: string;
  /** The early-list line on the new tab was clicked or closed, so it never shows again. */
  waitlistSeen?: boolean;
  /** The one-time "leave a review" line was clicked or closed, so it never shows again. */
  reviewSeen?: boolean;
}

export interface FolderNode {
  id: string;
  title: string;
  depth: number;
}
