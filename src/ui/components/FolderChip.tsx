import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Folder, Layers } from 'lucide-react';
import { folderPickCounts, setTodayFolder } from '../../core/daily';
import type { FolderNode } from '../../shared/types';
import { listFolders } from '../../sync/chromeSync';
import { announce } from '../useApp';

const WIDTH = 272;

/** "From all folders ▾": today's picks from one folder. Resets tomorrow. */
export function FolderChip({ folderId }: { folderId?: string }) {
  const [open, setOpen] = useState(false);
  const [folders, setFolders] = useState<FolderNode[]>([]);
  const [counts, setCounts] = useState(new Map<string, number>());
  const [names, setNames] = useState(new Map<string, string>());
  const [place, setPlace] = useState({ top: 0, left: 0 });
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listFolders()
      .then((all) => setNames(new Map(all.map((f) => [f.id, f.title]))))
      .catch(() => {});
  }, [folderId]);

  useEffect(() => {
    if (!open) return;
    Promise.all([listFolders(), folderPickCounts()])
      .then(([all, offer]) => {
        setCounts(offer);
        setFolders(all.filter((f) => offer.get(f.id)));
      })
      .catch(() => setFolders([]));
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const rect = trigger.current.getBoundingClientRect();
    setPlace({ top: rect.bottom + 8, left: Math.min(rect.left, window.innerWidth - WIDTH - 8) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = async (id: string | null) => {
    setOpen(false);
    await setTodayFolder(id);
    announce();
  };

  const label = folderId ? names.get(folderId) ?? 'One folder' : 'All folders';

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`folder-chip${folderId ? ' is-set' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Picks from: ${label}`}
        onClick={() => setOpen(!open)}
      >
        {folderId ? <Folder size={13} aria-hidden="true" /> : <Layers size={13} aria-hidden="true" />}
        <span>{label}</span>
        <ChevronDown size={13} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div className="menu folder-menu" ref={menu} role="menu" style={{ ...place, width: WIDTH }}>
            <p>Today's picks from</p>
            <button type="button" role="menuitemradio" aria-checked={!folderId} onClick={() => choose(null)}>
              <Layers size={16} aria-hidden="true" />
              All folders
              {!folderId && <Check className="menu-check" size={15} aria-hidden="true" />}
            </button>
            <div className="folder-menu-list">
              {folders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={folderId === f.id}
                  style={{ paddingLeft: 10 + Math.min(f.depth, 4) * 12 }}
                  onClick={() => choose(f.id)}
                >
                  <Folder size={16} aria-hidden="true" />
                  <span>{f.title}</span>
                  {folderId === f.id ? <Check className="menu-check" size={15} aria-hidden="true" /> : <small>{counts.get(f.id)}</small>}
                </button>
              ))}
            </div>
            <p className="menu-note">Back to all folders tomorrow.</p>
          </div>,
          document.body,
        )}
    </>
  );
}
