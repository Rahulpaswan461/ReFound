import { HERO_BOOKMARK } from './bookmark';
import { PRIVACY_URL } from './site';

/*
  The rest of the page, in the order a bookmark actually moves through
  ReFound. Every claim here matches the extension's real defaults:
  3 picks a day, snooze for 1, 3 or 7 days, keep-for-later in three weeks,
  "Done with it" moves the bookmark into a "ReFound – Done" Chrome folder.
*/

function Key({ children }: { children: string }) {
  return <kbd className="key">{children}</kbd>;
}

function Check({ on }: { on: boolean }) {
  return (
    <span className={`check ${on ? 'is-on' : ''}`} aria-hidden="true">
      {on && (
        <svg viewBox="0 0 12 12" width="10" height="10">
          <path d="M2.5 6.2 5 8.6l4.6-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

function FolderIcon() {
  return (
    <svg className="folder-icon" viewBox="0 0 20 16" width="16" height="13" aria-hidden="true">
      <path d="M1.5 3.2c0-.9.7-1.7 1.7-1.7h4.1l1.8 2h7.7c.9 0 1.7.7 1.7 1.7v7.6c0 .9-.8 1.7-1.7 1.7H3.2c-1 0-1.7-.8-1.7-1.7V3.2Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/* ---------- 1. How it works: four steps ---------- */

function StepFolders() {
  const rows: [string, boolean, boolean][] = [
    ['Bookmarks bar', true, false],
    ['Work tools', false, true],
    [HERO_BOOKMARK.folder, true, true],
    ['Reading', true, true],
    ['Other bookmarks', true, false],
  ];
  return (
    <div className="vignette v-folders" aria-hidden="true">
      <p className="v-title">Which folders should it pick from?</p>
      <ul>
        {rows.map(([name, on, child]) => (
          <li key={name} className={child ? 'is-child' : ''}>
            <Check on={on} />
            <FolderIcon />
            {name}
          </li>
        ))}
      </ul>
      <p className="v-hint">Untick folders of sites you already visit every day.</p>
    </div>
  );
}

function StepPicks() {
  return (
    <div className="vignette v-picks" aria-hidden="true">
      <div className="mini-card is-back two" />
      <div className="mini-card is-back one" />
      <div className="mini-card">
        <p className="mc-label">Worth a second look</p>
        <p className="mc-site">{HERO_BOOKMARK.site}</p>
        <p className="mc-title"><span className="chip-orange">{HERO_BOOKMARK.title}</span></p>
        <p className="mc-meta">{HERO_BOOKMARK.saved}, in {HERO_BOOKMARK.folder}.</p>
        <p className="mc-count">
          <span className="dots">
            <i className="on" />
            <i />
            <i />
          </span>
          1 of 3
        </p>
      </div>
    </div>
  );
}

function StepDecide() {
  return (
    <dl className="vignette v-decide">
      <div>
        <dt>
          <span className="pill pill-solid">Read now</span>
        </dt>
        <dd>Opens it in this tab.</dd>
      </div>
      <div>
        <dt>
          <span className="pill">Remind later</span>
        </dt>
        <dd>Tomorrow, in 3 days, next week, or a date you choose.</dd>
      </div>
      <div>
        <dt>
          <span className="pill">Dismiss</span>
        </dt>
        <dd>It stops coming back. Your bookmark stays where it is.</dd>
      </div>
    </dl>
  );
}

export function HowItWorks() {
  const steps = [
    {
      title: 'Add ReFound to Chrome',
      body: 'It takes over your new tab page. There is no account to make and nothing to import: ReFound reads the bookmarks you already have.',
      art: (
        <div className="vignette v-install" aria-hidden="true">
          <div className="v-toolbar">
            <span className="v-omnibox">Search Google or type a URL</span>
            <img src="./logo.png" alt="" width="22" height="22" />
          </div>
          <p className="v-install-note">ReFound found 214 bookmarks.</p>
        </div>
      ),
    },
    {
      title: 'Choose the folders it can pick from',
      body: 'Every folder starts ticked. Untick the ones full of sites you open every day, so your picks are things you actually forgot.',
      art: <StepFolders />,
    },
    {
      title: 'Open a new tab',
      body: 'ReFound shows three picks a day, favouring bookmarks saved more than a week ago. You can change it to anywhere from one to five.',
      art: <StepPicks />,
    },
    {
      title: 'Decide what happens to it',
      body: 'One click each. Nothing piles up: a pick you ignore simply makes room for another one tomorrow.',
      art: <StepDecide />,
    },
  ];

  return (
    <section className="flow how" id="how-it-works" aria-labelledby="how-title">
      <div className="flow-head">
        <h2 id="how-title">How it works</h2>
        <p>Four steps, and the last one repeats every day on its own.</p>
      </div>
      <ol className="steps">
        {steps.map((s, i) => (
          <li className="step" key={s.title}>
            <span className="step-num" aria-hidden="true">
              {i + 1}
            </span>
            <div className="step-text">
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
            <div className="step-art">{s.art}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- 2. After you read it ---------- */

export function AfterReading() {
  return (
    <section className="flow after" aria-labelledby="after-title">
      <div className="flow-head">
        <h2 id="after-title">After you read it</h2>
        <p>
          The next time you open a new tab, ReFound asks one question about the
          thing you just read.
        </p>
      </div>

      <div className="followup" aria-hidden="true">
        <span className="fu-icon" />
        <span className="fu-text">
          <small>You opened</small>
          <span className="chip-orange">{HERO_BOOKMARK.title}</span>
        </span>
        <span className="fu-actions">
          <span className="pill">Keep for later</span>
          <span className="pill pill-solid">Done with it</span>
        </span>
      </div>

      <div className="outcomes">
        <article className="outcome">
          <h3>Keep for later</h3>
          <p>
            Worth another look someday. It comes back as a pick in about three
            weeks.
          </p>
          <div className="calendar" aria-hidden="true">
            {Array.from({ length: 28 }, (_, i) => (
              <i key={i} className={i === 0 ? 'today' : i === 21 ? 'back' : ''} />
            ))}
          </div>
          <p className="cal-legend" aria-hidden="true">
            <span className="today">Today</span>
            <span className="back">Back as a pick</span>
          </p>
        </article>

        <article className="outcome">
          <h3>Done with it</h3>
          <p>
            Finished. ReFound moves the bookmark into a Chrome folder called
            “ReFound – Done”, so it stops coming back but is never deleted.
            Move it back from the Library whenever you like.
          </p>
          <ul className="tree" aria-hidden="true">
            <li>
              <FolderIcon /> Bookmarks bar
            </li>
            <li className="is-child">
              <FolderIcon /> {HERO_BOOKMARK.folder}
            </li>
            <li>
              <FolderIcon /> ReFound – Done
            </li>
            <li className="is-child">
              <span className="chip-orange small">{HERO_BOOKMARK.title}</span>
            </li>
          </ul>
        </article>
      </div>
    </section>
  );
}

/* ---------- 3. Quiet by design ---------- */

export function Quiet() {
  return (
    <section className="flow quiet" aria-labelledby="quiet-title">
      <div className="flow-head">
        <h2 id="quiet-title">It stays out of your way</h2>
        <p>
          You open dozens of tabs a day. ReFound only asks for your attention on
          the first one.
        </p>
      </div>

      <div className="tabs-compare">
        <figure>
          <figcaption>Your first new tab of the day</figcaption>
          <div className="nt-mini" aria-hidden="true">
            <p className="ntm-greet">Good morning.</p>
            <div className="ntm-search" />
            <div className="ntm-card">
              <p className="mc-label">Worth a second look</p>
              <p className="mc-title"><span className="chip-orange">{HERO_BOOKMARK.title}</span></p>
              <p className="ntm-actions">
                <span className="pill pill-solid">Read now</span>
                <span>Remind later</span>
                <span>Dismiss</span>
              </p>
            </div>
          </div>
        </figure>
        <figure>
          <figcaption>Every tab after you’ve acted on a pick</figcaption>
          <div className="nt-mini" aria-hidden="true">
            <p className="ntm-greet">Good morning.</p>
            <div className="ntm-search" />
            <div className="ntm-stack">
              {/* The full card that folds into the line below (motion only). */}
              <div className="ntm-card ntm-fold">
                <p className="mc-label">Worth a second look</p>
                <p className="mc-title light">Growing a Language</p>
                <p className="ntm-actions">
                  <span className="pill pill-solid">Read now</span>
                  <span>Remind later</span>
                  <span>Dismiss</span>
                </p>
              </div>
              <div className="ntm-line">
                <span>Growing a Language</span>
                <small>and 1 more today</small>
              </div>
            </div>
          </div>
        </figure>
      </div>

      <ul className="facts">
        <li>
          <strong>One line, not a feed.</strong> The rest of today’s picks wait,
          folded into a single line you can open.
        </li>
        <li>
          <strong>Pause any day.</strong> One click hides picks until tomorrow.
        </li>
        <li>
          <strong>A used slot stays empty.</strong> Acting on a pick never
          pulls in a replacement, so the list never grows.
        </li>
      </ul>
    </section>
  );
}

/* ---------- 4. When you have time ---------- */

export function MoreTime() {
  return (
    <section className="flow more" aria-labelledby="more-title">
      <div className="flow-head">
        <h2 id="more-title">On days you have more time</h2>
        <p>Small extras for when three picks aren’t enough.</p>
      </div>
      <dl className="ledger">
        <div>
          <dt>Show me another</dt>
          <dd>
            Ask for one more pick, up to three extra a day. <Key>N</Key>
          </dd>
        </div>
        <div>
          <dt>One folder at a time</dt>
          <dd>Take today’s picks from a single folder, like Reading or Videos.</dd>
        </div>
        <div>
          <dt>Your oldest save, weekly</dt>
          <dd>Once a week, the bookmark you’ve left unopened the longest.</dd>
        </div>
        <div>
          <dt>A one-line recap</dt>
          <dd>“Last week you revisited 4 saves.” Shown only when it’s true, never a zero.</dd>
        </div>
        <div>
          <dt>Shortcuts for everything</dt>
          <dd>
            Search with <Key>/</Key>, see them all with <Key>?</Key>
          </dd>
        </div>
        <div>
          <dt>Your own backgrounds</dt>
          <dd>Pick from ReFound’s photos and colours, or upload your own.</dd>
        </div>
      </dl>
    </section>
  );
}

/* ---------- 5. Library and search ---------- */

export function Library() {
  return (
    <section className="flow library" aria-labelledby="library-title">
      <div className="library-grid">
        <div className="flow-head">
          <h2 id="library-title">Everything you saved, findable</h2>
          <p>
            The new tab search box looks through your bookmarks as you type and
            searches the web with your usual engine when you press Enter.
          </p>
          <p>
            The Library shows every bookmark by folder and by what happened to
            it: still to revisit, opened, snoozed, dismissed or done.
          </p>
        </div>
        <figure className="library-shot">
          <div className="frame-bar" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <img
            src="./refound-library.png"
            width="1280"
            height="800"
            loading="lazy"
            alt="The ReFound Library: filters for To revisit, Opened, Snoozed, Dismissed and Done, a folder list, and bookmarks grouped by when they were saved."
          />
        </figure>
      </div>
    </section>
  );
}

/* ---------- 6. Privacy ---------- */

export function Privacy() {
  return (
    <section className="flow privacy" id="privacy" aria-labelledby="privacy-title">
      <h2 id="privacy-title">Your bookmarks stay in your browser.</h2>
      <div className="privacy-cols">
        <p>
          ReFound has no account, no server and no tracking. Your bookmarks,
          what you opened and your settings are stored on this device and
          nowhere else.
        </p>
        <dl className="permissions">
          <div>
            <dt>Reads</dt>
            <dd>Your Chrome bookmarks, to choose picks and build the Library.</dd>
          </div>
          <div>
            <dt>Changes</dt>
            <dd>One bookmark’s folder, only when you choose “Done with it”. Undo moves it back.</dd>
          </div>
          <div>
            <dt>Never</dt>
            <dd>Deletes a bookmark, or sends one anywhere.</dd>
          </div>
        </dl>
      </div>
      <a className="text-link" href={PRIVACY_URL}>
        Read the privacy policy
      </a>
    </section>
  );
}
