import { ArrowUpRight, X } from 'lucide-react';
import { REVIEW_URL } from '../../shared/links';
import { saveSettings } from '../../store/settings';

/** New tab: asks once for a store review, after ReFound has clearly been useful. Never comes back. */
export function ReviewLine() {
  const done = () => void saveSettings({ reviewSeen: true });
  return (
    <p className="recap review-line" role="note">
      <span>If ReFound has been useful, a short review helps other people find it.</span>
      <a href={REVIEW_URL} target="_blank" rel="noopener noreferrer" onClick={done}>
        Leave a review <ArrowUpRight size={14} aria-hidden="true" />
      </a>
      <button type="button" className="icon-button" aria-label="Not now" title="Not now" onClick={done}>
        <X size={15} aria-hidden="true" />
      </button>
    </p>
  );
}
