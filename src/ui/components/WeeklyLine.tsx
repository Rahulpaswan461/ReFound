import { Sparkles, X } from 'lucide-react';
import { closeWeeklyRecap, type WeeklyRecap } from '../../core/daily';

const saves = (n: number) => `${n} ${n === 1 ? 'save' : 'saves'}`;

export function recapText({ revisited, finished }: WeeklyRecap): string {
  if (!finished) return `Last week you revisited ${saves(revisited)}.`;
  if (!revisited) return `Last week you finished ${saves(finished)}.`;
  return `Last week you revisited ${saves(revisited)} and finished ${finished}.`;
}

export function WeeklyLine({ recap, onClose }: { recap: WeeklyRecap; onClose: () => void }) {
  return (
    <p className="recap" role="note">
      <Sparkles size={15} aria-hidden="true" />
      <span>{recapText(recap)}</span>
      <button
        type="button"
        className="icon-button"
        aria-label="Hide until next week"
        title="Hide until next week"
        onClick={() => closeWeeklyRecap().then(onClose)}
      >
        <X size={15} aria-hidden="true" />
      </button>
    </p>
  );
}
