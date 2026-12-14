import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BellOff, Check, ChevronDown, Hourglass, Moon, Plus, Sparkles, Sprout, X } from 'lucide-react';
import { dismiss, openBookmark, pauseToday, putBack, resumeToday, snooze, undoDismiss } from '../../core/actions';
import {
  activePicks, addExtraPick, extrasUsed, MAX_EXTRAS, pendingFollowUp, type PickView, prepareToday, weeklyRecap, type WeeklyRecap,
} from '../../core/daily';
import { ageInDays, savedAgo } from '../../shared/time';
import type { BookmarkRow } from '../../shared/types';
import { reviewDue } from '../../core/stats';
import { db } from '../../store/db';
import { fullReconcile } from '../../sync/chromeSync';
import { displayDomain } from '../../sync/normalize';
import { FolderChip } from '../components/FolderChip';
import { FollowUp } from '../components/FollowUp';
import { shortcutBlocked } from '../components/keys';
import { Shortcuts } from '../components/Shortcuts';
import { SnoozeMenu } from '../components/SnoozeMenu';
import { ReviewLine } from '../components/ReviewLine';
import { WaitlistLine } from '../components/Waitlist';
import { WeeklyLine } from '../components/WeeklyLine';
import { announce, faviconUrl, subscribe, useSettings, useToast } from '../useApp';

type View =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'picks'; picks: PickView[] }
  | { kind: 'off' }
  | { kind: 'paused' }
  | { kind: 'noBookmarks' }
  | { kind: 'allExcluded' }
  | { kind: 'nothingDue' }
  | { kind: 'done' };

function whyPicked(pick: PickView): string {
  if (pick.extra) return 'An extra pick for today.';
  if (pick.oldest) return 'Your oldest unopened save.';
  if (pick.fallback) return 'A newer save. Nothing older is due.';
  if (ageInDays(pick.dateAdded, Date.now()) >= 180) return 'One of your older saves.';
  return "You haven't seen this in a while.";
}

function capitalize(text: string): string {
  return text[0].toUpperCase() + text.slice(1);
}

function Pick({
  pick, folder, header, pager,
}: {
  pick: PickView;
  folder?: string;
  header: React.ReactNode;
  pager: React.ReactNode;
}) {
  const toast = useToast();

  const read = async () => {
    await openBookmark(pick.urlKey).catch((error) => console.warn('ReFound: could not record open', error));
    announce();
    window.location.assign(pick.url);
  };

  const remind = async (until: number) => {
    const previous = await snooze(pick.urlKey, until);
    announce();
    toast({
      text: `We'll remind you on ${new Date(until).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}.`,
      undo: async () => {
        await putBack(pick.urlKey, previous, 'snoozed');
        announce();
      },
    });
  };

  const drop = async () => {
    await dismiss(pick.urlKey);
    announce();
    toast({
      text: 'Dismissed. Your Chrome bookmark is safe.',
      undo: async () => {
        await undoDismiss(pick.urlKey);
        announce();
      },
    });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (shortcutBlocked(event)) return;
      const key = event.key.toLowerCase();
      const onPage = event.target === document.body || event.target === document.documentElement;
      if (key === 'o' || (key === 'enter' && onPage)) {
        event.preventDefault();
        void read();
      } else if (key === 'x') {
        event.preventDefault();
        void drop();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <article className="pick">
      {header}
      <div className="pick-body" key={pick.urlKey}>
      <p className="pick-source">
        <span className="site"><img src={faviconUrl(pick.url)} alt="" width="16" height="16" /></span>
        {displayDomain(pick.url)}
        {pick.oldest && (
          <span className="pick-tag"><Hourglass size={12} aria-hidden="true" /> Oldest unopened</span>
        )}
        {pick.extra && (
          <span className="pick-tag"><Plus size={12} aria-hidden="true" /> Extra</span>
        )}
      </p>
      <h2>
        <a href={pick.url} onClick={(e) => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); void read(); } }}>
          {pick.title || displayDomain(pick.url)}
        </a>
      </h2>
      <p className="pick-meta">
        Saved {savedAgo(pick.dateAdded, Date.now())}{folder ? `, in ${folder}` : ''}. {whyPicked(pick)}
      </p>
      </div>
      <div className="pick-actions">
        <button type="button" className="primary" onClick={read}>
          Read now <ArrowUpRight size={17} aria-hidden="true" />
        </button>
        <SnoozeMenu onSnooze={remind} hotkey="s" />
        <button type="button" className="ghost" onClick={drop} aria-label="Dismiss" title="Dismiss">
          <X size={17} aria-hidden="true" /> <span className="label">Dismiss</span>
        </button>
        {pager}
      </div>
    </article>
  );
}

function Quiet({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="quiet-card">
      {icon}
      <h2>{title}</h2>
      {children}
    </div>
  );
}

const libraryLink = <a href="#/library">Explore your library</a>;

type Exhausted = 'limit' | 'empty' | null;

/** "Show me another": one more pick for today, for days with time to spare. */
function MoreButton({ onMore, exhausted }: { onMore: () => void; exhausted: Exhausted }) {
  if (exhausted) {
    return (
      <p className="more-link is-done" role="status">
        {exhausted === 'limit' ? "That's plenty for today. New picks tomorrow." : "That's everything for today."}
      </p>
    );
  }
  return (
    <button type="button" className="more-link" onClick={onMore}>
      <Plus size={15} aria-hidden="true" /> Show me another <kbd>N</kbd>
    </button>
  );
}

/** Dots stop helping past this many picks; the count alone is clearer. */
const MAX_DOTS = 6;

export function Home() {
  const settings = useSettings();
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [index, setIndex] = useState(0);
  const [rows, setRows] = useState<BookmarkRow[]>([]);
  const [quiet, setQuiet] = useState(false);
  const [folderId, setFolderId] = useState<string>();
  const [followUp, setFollowUp] = useState<PickView | null>(null);
  const [recap, setRecap] = useState<WeeklyRecap | null>(null);
  const [reviewReady, setReviewReady] = useState(false);
  const [exhausted, setExhausted] = useState<Exhausted>(null);
  const decided = useRef(false);
  const jumpToLast = useRef(false);

  const load = useCallback(async () => {
    try {
      const today = settings.showRecommendations ? await prepareToday(fullReconcile) : null;
      const all = await db.bookmarks.toArray();
      setRows(all);
      setRecap(await weeklyRecap().catch(() => null));
      setReviewReady(await reviewDue().catch(() => false));
      if (!today) {
        setFollowUp(null);
        return setView({ kind: 'off' });
      }
      setFolderId(today.folderId);
      // Another tab may have used up today's extras.
      setExhausted((now) => (extrasUsed(today) >= MAX_EXTRAS ? 'limit' : now === 'limit' ? null : now));
      const paused = today.slots.some((s) => s.status === 'paused');
      setFollowUp(paused ? null : await pendingFollowUp().catch(() => null));
      const picks = await activePicks(today);
      if (jumpToLast.current && picks.length) {
        jumpToLast.current = false;
        setIndex(picks.length - 1);
      }
      if (picks.length) {
        if (!decided.current) {
          decided.current = true;
          // Stay open until a pick has been dealt with today; after that, later tabs show one line.
          const actedToday = today.slots.some((slot) => slot.status !== 'active');
          setQuiet(actedToday && settings.quietAfterFirst);
        }
        return setView({ kind: 'picks', picks });
      }
      if (today.slots.some((s) => s.status === 'paused')) return setView({ kind: 'paused' });
      if (today.slots.length) return setView({ kind: 'done' });
      if (!all.length) return setView({ kind: 'noBookmarks' });
      const excluded = new Set(settings.excludedFolderIds);
      const allOut = all.every((r) => r.ancestorIds.some((id) => excluded.has(id)));
      setView({ kind: allOut ? 'allExcluded' : 'nothingDue' });
    } catch (error) {
      console.warn('ReFound: could not load picks', error);
      setView({ kind: 'failed' });
    }
  }, [settings.showRecommendations, settings.quietAfterFirst, settings.excludedFolderIds]);

  useEffect(() => {
    void load();
    const refresh = () => {
      if (document.visibilityState === 'visible') void load();
    };
    const off = subscribe(load);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', load);
    return () => {
      off();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', load);
    };
  }, [load]);

  const picks = view.kind === 'picks' ? view.picks : [];
  const showReview = reviewReady && !settings.reviewSeen;
  const current = Math.min(index, Math.max(0, picks.length - 1));
  const pick = picks[current];

  useEffect(() => {
    if (picks.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest('input, textarea, select')) return;
      if (event.key === 'ArrowRight') setIndex((current + 1) % picks.length);
      if (event.key === 'ArrowLeft') setIndex((current - 1 + picks.length) % picks.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [current, picks.length]);

  // A different folder may have more to offer.
  useEffect(() => setExhausted((now) => (now === 'empty' ? null : now)), [folderId]);

  const more = useCallback(async () => {
    if (exhausted) return;
    const result = await addExtraPick().catch(() => 'empty' as const);
    if (result !== 'added') return setExhausted(result);
    jumpToLast.current = true;
    setQuiet(false);
    announce();
  }, [exhausted]);

  useEffect(() => {
    if (view.kind !== 'picks' && view.kind !== 'done') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'n' || shortcutBlocked(event)) return;
      event.preventDefault();
      void more();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [view.kind, more]);

  const recent = useMemo(() => {
    const shown = new Set(picks.map((p) => p.urlKey));
    return [...rows].filter((r) => !shown.has(r.urlKey)).sort((a, b) => b.dateAdded - a.dateAdded).slice(0, 3);
  }, [rows, picks]);

  const folderOf = (urlKey: string) => rows.find((r) => r.urlKey === urlKey)?.folderPath.split(' / ').at(-1);

  return (
    <>
      {followUp && <FollowUp key={followUp.urlKey} pick={followUp} />}
      {view.kind === 'picks' && quiet && (
        <button type="button" className="pick-quiet" aria-expanded="false" onClick={() => setQuiet(false)}>
          <Sparkles size={16} aria-hidden="true" />
          <span>{picks[0].title || displayDomain(picks[0].url)}</span>
          {picks.length > 1 && <small>and {picks.length - 1} more today</small>}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      )}
      {view.kind === 'picks' && !quiet && (
        <section className="rediscover" aria-label="Today's picks">
          <Pick
            pick={pick}
            folder={folderOf(pick.urlKey)}
            header={
              <div className="section-head">
                <div className="section-title">
                  <h2>Worth a second look</h2>
                  <FolderChip folderId={folderId} />
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Pause for today"
                  title="Pause for today"
                  onClick={() => pauseToday().then(announce)}
                >
                  <BellOff size={15} aria-hidden="true" />
                </button>
              </div>
            }
            pager={picks.length > 1 && (
              <div className="pick-pager">
                {picks.length <= MAX_DOTS && (
                  <div className="pick-dots" role="tablist" aria-label="Choose a pick">
                    {picks.map((p, i) => (
                      <button
                        key={p.urlKey}
                        type="button"
                        role="tab"
                        aria-selected={i === current}
                        aria-label={p.title || displayDomain(p.url)}
                        onClick={() => setIndex(i)}
                      />
                    ))}
                  </div>
                )}
                <span>{current + 1} of {picks.length}</span>
                <button type="button" className="icon-button" aria-label="Previous pick" onClick={() => setIndex((current - 1 + picks.length) % picks.length)}>
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
                <button type="button" className="icon-button" aria-label="Next pick" onClick={() => setIndex((current + 1) % picks.length)}>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          />
          <div className="pick-more">
            <MoreButton onMore={more} exhausted={exhausted} />
            <Shortcuts />
          </div>
        </section>
      )}

      {view.kind === 'paused' && (
        <p className="quiet-line">
          Picks are paused for today.
          <button type="button" onClick={() => resumeToday().then(announce)}>Resume</button>
        </p>
      )}
      {view.kind === 'failed' && (
        <Quiet icon={<Moon />} title="ReFound couldn't open its local data">
          <p>Search still works. Reload this tab to try again.</p>
        </Quiet>
      )}
      {view.kind === 'noBookmarks' && (
        <Quiet icon={<Sprout />} title="Good ideas start with a bookmark">
          <p>Save a page with ⌘D on Mac or Ctrl+D on Windows. ReFound will bring it back here when you've had time to forget it.</p>
        </Quiet>
      )}
      {view.kind === 'allExcluded' && (
        <Quiet icon={<Moon />} title="All of your folders are turned off">
          <p><a href="#/settings">Choose folders in Settings</a> to get picks again.</p>
        </Quiet>
      )}
      {view.kind === 'nothingDue' && (
        <Quiet icon={<Moon />} title="Nothing to resurface today">
          <p>Your bookmarks are resting. {libraryLink}</p>
        </Quiet>
      )}
      {view.kind === 'done' && (
        <Quiet icon={<Check />} title="Done for today">
          <p>New picks arrive tomorrow. {libraryLink}</p>
          <MoreButton onMore={more} exhausted={exhausted} />
        </Quiet>
      )}

      {recap && view.kind !== 'loading' && <WeeklyLine recap={recap} onClose={() => setRecap(null)} />}
      {/* One note at a time: the early-list line waits while the weekly line is up. */}
      {/* The review line, shown once, goes before the early list. */}
      {!recap && showReview && view.kind !== 'loading' && view.kind !== 'failed' && <ReviewLine />}
      {!recap && !showReview && view.kind !== 'loading' && view.kind !== 'failed' && <WaitlistLine />}

      {view.kind !== 'loading' && view.kind !== 'paused' && !quiet && recent.length > 0 && (
        <section className="recent" aria-label="Recently saved">
          <h2>Recently saved</h2>
          <ul>
            {recent.map((r) => (
              <li key={r.id}>
                <a href={r.url} title={r.title}>
                  <span className="site"><img src={faviconUrl(r.url)} alt="" width="16" height="16" /></span>
                  <span>
                    <strong>{r.title || displayDomain(r.url)}</strong>
                    <small>{capitalize(savedAgo(r.dateAdded, Date.now()))}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

    </>
  );
}
