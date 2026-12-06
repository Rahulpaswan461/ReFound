import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { HERO_BOOKMARK } from './bookmark';

gsap.registerPlugin(useGSAP);

type Phase = 'idle' | 'playing' | 'done';

/* What the visitor chose for the pick, once it has landed. */
type Outcome =
  | { kind: 'menu' }
  | { kind: 'snoozed'; until: Date }
  | { kind: 'read' }
  | { kind: 'dismissed' }
  | null;

// The same choices as ReFound's own Remind later menu.
const REMIND = [
  { label: 'Tomorrow', days: 1 },
  { label: 'In three days', days: 3 },
  { label: 'Next week', days: 7 },
] as const;

function daysFromNow(days: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

const longDate = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDate = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

const RESULT: Record<'read' | 'dismissed', string> = {
  read: 'Opened. Next time, ReFound asks if you want to keep it for later or you’re done with it.',
  dismissed: 'Dismissed. It won’t come back as a pick, and the bookmark stays where it is.',
};

const FOLDER = [
  { title: 'Inventing on Principle', site: 'vimeo.com', saved: '2 years ago', tone: 'kraft' },
  { title: HERO_BOOKMARK.title, site: HERO_BOOKMARK.site, saved: '1 year ago', tone: 'orange' },
  { title: 'Growing a Language', site: 'youtube.com', saved: '1 year ago', tone: 'sage' },
  { title: 'The Mess We’re In', site: 'youtube.com', saved: '8 months ago', tone: 'cream' },
] as const;

const STATUS: Record<Phase, string> = {
  idle: '',
  playing: 'Opening a new tab.',
  done: `New tab open. ReFound picked ${HERO_BOOKMARK.title} from your ${HERO_BOOKMARK.folder} folder.`,
};

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Demo() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLLIElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  phaseRef.current = phase;
  const [outcome, setOutcome] = useState<Outcome>(null);
  const remindButton = useRef<HTMLButtonElement>(null);
  const menuFirst = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);

  const { contextSafe } = useGSAP({ scope: root });

  const play = contextSafe(() => {
    if (!stage.current || !source.current || !target.current || !flyer.current) return;

    // Start from the untouched page every time, so Replay is a true replay.
    tl.current?.revert();
    setOutcome(null);
    setPhase('playing');

    // On small screens the new tab sits below the folder: bring it into view.
    const still = reducedMotion();
    const browserBox = stage.current.querySelector('.demo-browser')!.getBoundingClientRect();
    if (browserBox.bottom > window.innerHeight) {
      stage.current.scrollIntoView({ block: 'end', behavior: still ? 'auto' : 'smooth' });
    }

    const box = stage.current.getBoundingClientRect();
    const rel = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, width: r.width, height: r.height };
    };
    const from = rel(source.current.querySelector('.row-chip')!);
    const to = rel(target.current);
    const fromSize = parseFloat(getComputedStyle(source.current.querySelector('.row-chip')!).fontSize);
    const toSize = parseFloat(getComputedStyle(target.current).fontSize);

    const done = contextSafe(() => setPhase('done'));
    const t = gsap.timeline({ onComplete: done });
    tl.current = t;

    const chip = source.current.querySelector('.row-chip')!;
    const slot = source.current.querySelector('.chip-slot')!;

    if (still) {
      // No travel: swap to the finished state with a short cross-fade.
      t.set('.view-idle', { autoAlpha: 0 })
        .set(chip, { autoAlpha: 0 })
        .set(slot, { outlineColor: '#c4b493' })
        .set([target.current, '.nt-reveal'], { autoAlpha: 1 })
        .set('.pick-slot', { outlineColor: 'transparent' })
        .fromTo('.view-newtab', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
      return;
    }

    t.to('.view-idle', { autoAlpha: 0, duration: 0.25 })
      .fromTo('.view-newtab', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, '<')
      .fromTo(
        '.nt-greet, .nt-search, .nt-card',
        { y: 14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.09, ease: 'power2.out' },
        '<0.1',
      )
      // Lift the bookmark out of the folder…
      .set(flyer.current, { ...from, fontSize: fromSize, autoAlpha: 1 }, 0.35)
      .set(chip, { autoAlpha: 0 }, 0.35)
      .set(slot, { outlineColor: '#c4b493' }, 0.35)
      .to(flyer.current, { y: from.y - 14, rotation: -4, scale: 1.04, duration: 0.3, ease: 'power2.out' }, 0.4)
      // …and carry it into the daily pick.
      .to(flyer.current, {
        x: to.x,
        y: to.y,
        width: to.width,
        height: to.height,
        fontSize: toSize,
        rotation: 0,
        scale: 1,
        duration: 1,
        ease: 'power3.inOut',
      })
      .set(target.current, { autoAlpha: 1 })
      .set('.pick-slot', { outlineColor: 'transparent' }, '<')
      .set(flyer.current, { autoAlpha: 0 })
      .fromTo('.nt-reveal', { y: 6, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.08 });
  });

  // Play once on its own when the demo scrolls into view, so visitors see a
  // bookmark come back without having to find the button. Replay still works.
  const autoplayed = useRef(false);
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => {
    const el = stage.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || autoplayed.current) return;
        autoplayed.current = true;
        io.disconnect();
        if (phaseRef.current === 'idle') setTimeout(() => phaseRef.current === 'idle' && playRef.current(), 350);
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onClick = () => {
    if (phase === 'playing') return;
    play();
  };

  // Move focus with the card's content, so keyboard users never lose their place.
  const moved = useRef(false);
  const choose = (next: Outcome) => {
    moved.current = true;
    setOutcome(next);
  };
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (outcome?.kind === 'menu') menuFirst.current?.focus();
    else if (outcome) undoButton.current?.focus();
    else remindButton.current?.focus();
  }, [outcome]);

  const status =
    outcome?.kind === 'snoozed'
      ? `Snoozed. It comes back on ${longDate(outcome.until)}.`
      : outcome?.kind === 'read' || outcome?.kind === 'dismissed'
        ? RESULT[outcome.kind]
        : STATUS[phase];

  return (
    <section className="demo" id="demo" ref={root} aria-labelledby="demo-title">
      <div className="demo-head">
        <h2 id="demo-title">Watch one come back</h2>
        <p>
          This is a folder of talks someone saved and never opened again. Open
          a new tab and ReFound brings one of them back.
        </p>
        <button
          type="button"
          className="btn btn-large demo-button"
          onClick={onClick}
          aria-disabled={phase === 'playing'}
          aria-controls="demo-stage"
        >
          {phase === 'done' ? (
            <>
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                <path
                  d="M4 10a6 6 0 1 0 1.8-4.3M4 3.5v3.2h3.2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Replay
            </>
          ) : (
            'Open a new tab'
          )}
        </button>
        <p className="sr-only" aria-live="polite">
          {status}
        </p>
      </div>

      <div className="demo-stage" id="demo-stage" ref={stage}>
        <div className="folder">
          <div className="folder-tab">{HERO_BOOKMARK.folder}</div>
          <div className="folder-body">
            <p className="folder-meta">4 bookmarks</p>
            <ul>
              {FOLDER.map((b) => (
                <li
                  key={b.title}
                  className={`row tone-${b.tone}`}
                  ref={b.tone === 'orange' ? source : undefined}
                >
                  <span className="chip-slot">
                    <span className="row-chip">{b.title}</span>
                  </span>
                  <span className="row-meta">
                    {b.site}, saved {b.saved}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="demo-browser">
          <div className="db-bar" aria-hidden="true">
            <span className="db-lights">
              <i />
              <i />
              <i />
            </span>
            <span className="db-tab">
              <img src="./logo.png" alt="" width="14" height="14" />
              New Tab
            </span>
          </div>
          <div className="db-view">
            <div className="view-idle">
              <p>{phase === 'idle' ? 'Press Open a new tab to see what comes back.' : ''}</p>
            </div>
            <div className="view-newtab" aria-hidden={phase !== 'done'} inert={phase !== 'done'}>
              <p className="nt-greet">Good morning.</p>
              <div className="nt-search">Search the web or your bookmarks</div>
              <div className="nt-card">
                <p className="nt-label">Worth a second look</p>
                <p className="nt-site">{HERO_BOOKMARK.site}</p>
                <div className="pick-slot">
                  <div className="pick-title" ref={target}>
                    {HERO_BOOKMARK.title}
                  </div>
                </div>
                <p className="nt-meta nt-reveal">
                  {HERO_BOOKMARK.saved}, in {HERO_BOOKMARK.folder}. One of your older saves.
                </p>
                <div className="nt-actions nt-reveal">
                  {outcome === null && (
                    <>
                      <button type="button" className="nt-read" onClick={() => choose({ kind: 'read' })}>
                        Read now
                      </button>
                      <button
                        type="button"
                        ref={remindButton}
                        onClick={() => choose({ kind: 'menu' })}
                      >
                        Remind later
                      </button>
                      <button type="button" onClick={() => choose({ kind: 'dismissed' })}>
                        Dismiss
                      </button>
                    </>
                  )}

                  {outcome?.kind === 'menu' && (
                    <div
                      className="nt-remind"
                      role="group"
                      aria-label="Remind me"
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') choose(null);
                      }}
                    >
                      <span className="nt-remind-label">Remind me</span>
                      {REMIND.map((r, i) => (
                        <button
                          type="button"
                          key={r.label}
                          ref={i === 0 ? menuFirst : undefined}
                          onClick={() => choose({ kind: 'snoozed', until: daysFromNow(r.days) })}
                        >
                          {r.label}
                          <small>{shortDate(daysFromNow(r.days))}</small>
                        </button>
                      ))}
                      <button type="button" className="nt-cancel" onClick={() => choose(null)}>
                        Cancel
                      </button>
                    </div>
                  )}

                  {outcome && outcome.kind !== 'menu' && (
                    <div className="nt-result">
                      <p>
                        {outcome.kind === 'snoozed' ? (
                          <>
                            <strong>Back on {longDate(outcome.until)}.</strong> It leaves today’s picks and returns on its own.
                          </>
                        ) : (
                          RESULT[outcome.kind]
                        )}
                      </p>
                      <button type="button" ref={undoButton} className="nt-undo" onClick={() => choose(null)}>
                        Undo
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flyer" ref={flyer} aria-hidden="true">
          {HERO_BOOKMARK.title}
        </div>
      </div>
    </section>
  );
}
