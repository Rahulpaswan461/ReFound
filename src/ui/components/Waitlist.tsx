import { ArrowUpRight, Sparkles, X } from 'lucide-react';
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

/** New tab: one line, until it's clicked or closed. Never comes back after that. */
export function WaitlistLine() {
  const { waitlistSeen } = useSettings();
  const link = waitlistLink('extension');
  if (!link || waitlistSeen) return null;
  const done = () => void saveSettings({ waitlistSeen: true });
  return (
    <p className="waitlist-line" role="note">
      <Sparkles size={15} aria-hidden="true" />
      <span>Coming soon: your X and Instagram saves, here too.</span>
      <a href={link} target="_blank" rel="noopener noreferrer" onClick={done}>
        Join the early list <ArrowUpRight size={14} aria-hidden="true" />
      </a>
      <button type="button" className="icon-button" aria-label="Not interested" title="Not interested" onClick={done}>
        <X size={15} aria-hidden="true" />
      </button>
    </p>
  );
}
