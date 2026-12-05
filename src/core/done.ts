import type { DoneOrigin, HistoryRow } from '../shared/types';
import { db } from '../store/db';
import { getSettings, saveSettings } from '../store/settings';
import { fullReconcile } from '../sync/chromeSync';

export const DONE_FOLDER_TITLE = 'ReFound – Done';

/** "Other bookmarks", where new folders go. Older Chrome versions have no folderType, so fall back to position. */
async function otherBookmarksId(): Promise<string> {
  const [root] = await chrome.bookmarks.getTree();
  const roots = root.children ?? [];
  const other = roots.find((n) => (n as { folderType?: string }).folderType === 'other') ?? roots[1] ?? roots[0];
  return other.id;
}

async function exists(id: string | undefined): Promise<boolean> {
  if (!id) return false;
  try {
    const [node] = await chrome.bookmarks.get(id);
    return !!node && node.url === undefined;
  } catch {
    return false;
  }
}

/** The Done folder's ID, creating the folder if it was never made or has been deleted. */
export async function ensureDoneFolder(): Promise<string> {
  const { doneFolderId } = await getSettings();
  if (await exists(doneFolderId)) return doneFolderId!;
  // After clearing ReFound data, pick up the folder that's already there instead of making a second one.
  const parentId = await otherBookmarksId();
  const existing = (await chrome.bookmarks.getChildren(parentId)).find((n) => !n.url && n.title === DONE_FOLDER_TITLE);
  const folder = existing ?? (await chrome.bookmarks.create({ parentId, title: DONE_FOLDER_TITLE }));
  await saveSettings({ doneFolderId: folder.id });
  return folder.id;
}

/** Moves every saved copy of a link into the Done folder. Nothing is deleted. Returns history for undo. */
export async function markDone(urlKey: string, now = new Date()): Promise<HistoryRow | undefined> {
  const folderId = await ensureDoneFolder();
  const copies = await db.bookmarks.where('urlKey').equals(urlKey).toArray();
  const doneFrom: DoneOrigin[] = [];
  for (const copy of copies) {
    const [node] = await chrome.bookmarks.get(copy.id).catch(() => []);
    if (!node || node.parentId === folderId || node.parentId === undefined) continue;
    doneFrom.push({ bookmarkId: node.id, parentId: node.parentId, index: node.index ?? 0 });
    await chrome.bookmarks.move(node.id, { parentId: folderId });
  }
  const previous = await db.history.get(urlKey);
  const base = previous ?? { urlKey, timesShown: 0, ignoredCount: 0, openedCount: 0, snoozedCount: 0 };
  await db.history.put({ ...base, doneAt: now.getTime(), doneFrom, followUpAt: now.getTime() });
  await fullReconcile();
  return previous;
}

/**
 * Moves a link out of the Done folder to where it was, or to Other bookmarks if that folder is gone.
 * With `undo`, history goes back to exactly how it was before Done; otherwise Done is simply cleared.
 */
export async function moveBack(urlKey: string, undo?: { previous: HistoryRow | undefined }): Promise<void> {
  const { doneFolderId } = await getSettings();
  const h = await db.history.get(urlKey);
  const origins = new Map((h?.doneFrom ?? []).map((o) => [o.bookmarkId, o]));
  const copies = await db.bookmarks.where('urlKey').equals(urlKey).toArray();
  for (const copy of copies) {
    if (!doneFolderId || !copy.ancestorIds.includes(doneFolderId)) continue;
    const origin = origins.get(copy.id);
    if (origin && (await exists(origin.parentId))) {
      const siblings = await chrome.bookmarks.getChildren(origin.parentId);
      await chrome.bookmarks.move(copy.id, { parentId: origin.parentId, index: Math.min(origin.index, siblings.length) });
    } else {
      await chrome.bookmarks.move(copy.id, { parentId: await otherBookmarksId() });
    }
  }
  if (undo?.previous) await db.history.put(undo.previous);
  else if (undo) await db.history.delete(urlKey);
  else if (h) await db.history.put({ ...h, doneAt: undefined, doneFrom: undefined });
  await fullReconcile();
}
