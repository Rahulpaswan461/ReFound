import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../store/db';
import { getSettings, saveSettings } from '../store/settings';
import { DONE_FOLDER_TITLE, ensureDoneFolder, markDone, moveBack } from './done';

type Node = chrome.bookmarks.BookmarkTreeNode;

/** A small in-memory Chrome bookmark tree. */
function fakeBookmarks() {
  let next = 100;
  const nodes = new Map<string, Node>();
  const add = (node: Node) => {
    nodes.set(node.id, node);
    if (node.parentId) {
      const parent = nodes.get(node.parentId)!;
      parent.children!.push(node);
    }
    return node;
  };
  const reindex = (parent: Node) => parent.children!.forEach((c, i) => (c.index = i));
  add({ id: '0', title: '', children: [], syncing: false } as Node);
  add({ id: '1', parentId: '0', title: 'Bookmarks bar', children: [], syncing: false } as Node);
  add({ id: '2', parentId: '0', title: 'Other bookmarks', children: [], syncing: false } as Node);
  add({ id: '5', parentId: '1', title: 'Reading', children: [], syncing: false } as Node);
  [['a', '5'], ['b', '5'], ['c', '5'], ['a2', '1']].forEach(([id, parentId]) =>
    add({ id, parentId, title: id, url: `https://${id === 'a2' ? 'a' : id}.com`, dateAdded: 1, syncing: false } as Node));
  for (const n of nodes.values()) if (n.children) reindex(n);

  const api = {
    async getTree() { return [structuredClone(nodes.get('0')!)]; },
    async get(id: string) {
      const n = nodes.get(id);
      if (!n) throw new Error("Can't find bookmark for id.");
      return [{ ...n, children: undefined }];
    },
    async getChildren(id: string) { return nodes.get(id)!.children!.map((c) => ({ ...c })); },
    async create({ parentId, title }: { parentId: string; title: string }) {
      const node = add({ id: String(next++), parentId, title, children: [], syncing: false } as Node);
      reindex(nodes.get(parentId)!);
      return node;
    },
    async move(id: string, { parentId, index }: { parentId: string; index?: number }) {
      const n = nodes.get(id)!;
      const from = nodes.get(n.parentId!)!;
      from.children = from.children!.filter((c) => c.id !== id);
      reindex(from);
      const to = nodes.get(parentId)!;
      to.children!.splice(index ?? to.children!.length, 0, n);
      n.parentId = parentId;
      reindex(to);
      return n;
    },
    remove(id: string) {
      const n = nodes.get(id)!;
      const parent = nodes.get(n.parentId!)!;
      parent.children = parent.children!.filter((c) => c.id !== id);
      nodes.delete(id);
    },
    parentOf: (id: string) => nodes.get(id)!.parentId,
    indexOf: (id: string) => nodes.get(id)!.index,
  };
  return api;
}

let bookmarks: ReturnType<typeof fakeBookmarks>;

beforeEach(async () => {
  bookmarks = fakeBookmarks();
  (globalThis as unknown as { chrome: { bookmarks: unknown } }).chrome.bookmarks = bookmarks;
  await Promise.all(db.tables.map((t) => t.clear()));
  await saveSettings({ doneFolderId: undefined });
  const { fullReconcile } = await import('../sync/chromeSync');
  await fullReconcile();
});

describe('Done folder', () => {
  it('is created once under Other bookmarks', async () => {
    const id = await ensureDoneFolder();
    expect(await ensureDoneFolder()).toBe(id);
    const [node] = await bookmarks.get(id);
    expect(node.title).toBe(DONE_FOLDER_TITLE);
    expect(node.parentId).toBe('2');
    expect((await getSettings()).doneFolderId).toBe(id);
  });

  it('reuses an existing Done folder when ReFound forgot its ID', async () => {
    const first = await ensureDoneFolder();
    await saveSettings({ doneFolderId: undefined });
    expect(await ensureDoneFolder()).toBe(first);
  });

  it('is made again if the person deleted it', async () => {
    const first = await ensureDoneFolder();
    bookmarks.remove(first);
    expect(await ensureDoneFolder()).not.toBe(first);
  });
});

describe('markDone and moveBack', () => {
  it('moves every copy and records where each came from', async () => {
    await markDone('https://a.com');
    const folder = (await getSettings()).doneFolderId!;
    expect(bookmarks.parentOf('a')).toBe(folder);
    expect(bookmarks.parentOf('a2')).toBe(folder);
    const h = (await db.history.get('https://a.com'))!;
    expect(h.doneAt).toBeTypeOf('number');
    expect([...h.doneFrom!].sort((x, y) => x.bookmarkId.localeCompare(y.bookmarkId))).toEqual([
      { bookmarkId: 'a', parentId: '5', index: 0 },
      { bookmarkId: 'a2', parentId: '1', index: 1 },
    ]);
    expect((await db.bookmarks.get('a'))!.ancestorIds).toContain(folder);
  });

  it('undo puts each copy back in its folder and position', async () => {
    const previous = await markDone('https://a.com');
    await moveBack('https://a.com', { previous });
    expect(bookmarks.parentOf('a')).toBe('5');
    expect(bookmarks.indexOf('a')).toBe(0);
    expect(bookmarks.parentOf('a2')).toBe('1');
    expect(await db.history.get('https://a.com')).toEqual(previous);
  });

  it('falls back to Other bookmarks when the old folder is gone', async () => {
    await markDone('https://b.com');
    bookmarks.remove('5');
    await (await import('../sync/chromeSync')).fullReconcile();
    await moveBack('https://b.com');
    expect(bookmarks.parentOf('b')).toBe('2');
    expect((await db.history.get('https://b.com'))!.doneAt).toBeUndefined();
  });
});
