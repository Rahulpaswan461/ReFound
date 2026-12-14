import { useState } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { waitlistLink } from '../../shared/links';
import { saveSettings } from '../../store/settings';
import { useSettings } from '../useApp';

const PITCH = 'Your X and Instagram saves';

/** Settings: a calm preview of what may come next, with a link to the early list. */
export function WaitlistCard() {
  const link = waitlistLink('extension');
  if (!link) return null;
  return (
    <section className="preview-card" aria-label="Coming soon">
      <p className="eyebrow"><Sparkles size={13} aria-hidden="true" /> Coming soon</p>
      <h2>{PITCH}</h2>
      <p>
        Most of what people save now lives on X and Instagram. ReFound may bring those back here too, the same
        quiet way. Join the early list to hear first and help shape it.
      </p>
      <a className="ghost outline" href={link} target="_blank" rel="noopener noreferrer">
        Join the early list <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </section>
  );
}

/**
 * New tab: one plain question under today's picks, with a single answer that
 * opens the early-list form. After the click the card thanks them in place;
 * the next new tab no longer shows it.
 */
export function WaitlistLine() {
  const { waitlistSeen } = useSettings();
  const [thanked, setThanked] = useState(false);
  const link = waitlistLink('extension');
  if (!link || (waitlistSeen && !thanked)) return null;

  if (thanked) {
    return (
      <section className="waitlist-line is-thanked" role="status" aria-labelledby="waitlist-ask">
        <div className="waitlist-text">
          <p className="waitlist-label">You're on the list</p>
          <h2 id="waitlist-ask">Thanks. You'll hear first when it's ready.</h2>
          <p className="waitlist-note">Didn’t finish the form? It’s also in Settings, under Coming soon.</p>
        </div>
      </section>
    );
  }

  const done = () => {
    setThanked(true);
    void saveSettings({ waitlistSeen: true });
  };
  return (
    <section className="waitlist-line" aria-labelledby="waitlist-ask">
      <div className="waitlist-text">
        <p className="waitlist-label">A question from the maker</p>
        <h2 id="waitlist-ask">Want your X and Instagram saves here too?</h2>
        <p className="waitlist-note">Free to join the early list. It may become a paid add-on.</p>
      </div>
      <div className="waitlist-actions">
        <a
          className="ghost outline"
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          title="Opens a short Google Form"
          onClick={done}
        >
          Yes, I'd use this <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
