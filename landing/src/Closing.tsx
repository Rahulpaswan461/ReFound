import { waitlistLink, type WaitlistSource } from '../../src/shared/links';
import { PRIVACY_URL, STORE_URL } from './site';

/* ---------- Coming next: X and Instagram saves ---------- */

// ?ref=x or ?ref=linkedin on a shared link tags sign-ups with where they came from.
function source(): WaitlistSource {
  // No address to read while the build writes the page's HTML.
  if (typeof window === 'undefined') return 'site';
  const ref = new URLSearchParams(window.location.search).get('ref');
  return ref === 'x' || ref === 'linkedin' ? ref : 'site';
}

export function ComingNext() {
  const link = waitlistLink(source());
  return (
    <section className="flow next" aria-labelledby="next-title">
      <div className="next-art" aria-hidden="true">
        <div className="paper paper-ink">
          <span>X</span>
        </div>
        <div className="paper paper-kraft">
          <span>Instagram</span>
        </div>
      </div>
      <div className="next-copy">
        <p className="next-kicker">Coming next</p>
        <h2 id="next-title">Your X and Instagram saves, back on your new tab.</h2>
        <p>
          For a lot of people, the best things they save now live in X bookmarks
          and Instagram saved posts, and they rarely see them again. ReFound may
          bring those back the same quiet way. Join the early list to hear first
          and help decide how it works.
        </p>
        {link ? (
          <>
            <a className="btn btn-large btn-outline" href={link} target="_blank" rel="noopener noreferrer" data-waitlist>
              Join the early list
            </a>
            <p className="fine">
              A short Google Form: your email and a few questions. It’s only used
              to contact you about this feature.
            </p>
          </>
        ) : (
          <p className="fine" data-waitlist-pending>
            The early list opens soon.
          </p>
        )}
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

const FAQ: [string, string][] = [
  ['Is ReFound free?', 'Yes. The extension is free, with no account and nothing to sign up for.'],
  [
    'Does it change or delete my bookmarks?',
    'It never deletes anything. The only change it makes is moving a bookmark into a “ReFound – Done” folder when you choose “Done with it”, and undo moves it back.',
  ],
  [
    'How does it choose what to show?',
    'It picks from the folders you chose, favouring bookmarks saved more than a week ago that you haven’t opened recently, and skipping anything you snoozed or dismissed. If none qualify, it uses newer ones.',
  ],
  [
    'What happens to my new tab page?',
    'ReFound replaces it, with a search box that uses your default search engine. Chrome may ask once whether to keep the change.',
  ],
  ['Can I get fewer picks, or none on some days?', 'Choose between one and five picks a day in Settings, or pause picks for the rest of any day with one click.'],
  [
    'What if I uninstall it?',
    'Your new tab goes back to Chrome’s own, and your bookmarks stay exactly where they are, including anything in the “ReFound – Done” folder.',
  ],
  ['Does anything leave my computer?', 'No. ReFound has no server. Searches go to your search engine, the same as Chrome’s own new tab.'],
];

export function Faq() {
  return (
    <section className="flow faq" aria-labelledby="faq-title">
      <h2 id="faq-title">Questions</h2>
      <div className="faq-list">
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/* ---------- Final call and footer ---------- */

export function FinalCall() {
  return (
    <section className="final" aria-labelledby="final-title">
      <div className="final-papers" aria-hidden="true">
        <div className="paper paper-kraft">
          <span>Read later</span>
        </div>
        <div className="paper paper-sage">
          <span>Recipes</span>
        </div>
        <div className="paper paper-orange">
          <span>Design</span>
        </div>
      </div>
      <h2 id="final-title">
        <span className="line">Your saves</span>
        <span className="line line-two">are waiting.</span>
      </h2>
      <a className="btn btn-large btn-invert" href={STORE_URL} data-cta="final">
        Add to Chrome
      </a>
      <p className="fine">Free. No account. Works with the bookmarks you already have.</p>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <a className="brand" href="./" aria-label="ReFound home">
        <img src="./logo.png" alt="" width="26" height="26" />
        <span>ReFound</span>
      </a>
      <nav aria-label="Footer">
        <a href={STORE_URL}>Chrome Web Store</a>
        <a href={PRIVACY_URL}>Privacy policy</a>
      </nav>
    </footer>
  );
}
