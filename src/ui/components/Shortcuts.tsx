import { useEffect, useRef, useState } from 'react';
import { Keyboard, X } from 'lucide-react';
import { shortcutBlocked } from './keys';

const KEYS: [string[], string][] = [
  [['O'], 'Open the pick'],
  [['S'], 'Remind me later'],
  [['X'], 'Dismiss'],
  [['N'], 'Show me another'],
  [['←', '→'], 'Previous or next pick'],
  [['K'], 'Keep for later, after reading'],
  [['D'], 'Done with it, after reading'],
  [['/'], 'Search'],
];

export function Shortcuts() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (open && event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
        return;
      }
      if (event.key !== '?' || shortcutBlocked(event)) return;
      event.preventDefault();
      setOpen((v) => !v);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="shortcuts">
      <button
        ref={trigger}
        type="button"
        className="more-link"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Keyboard size={15} aria-hidden="true" /> Shortcuts <kbd>?</kbd>
      </button>
      {open && (
        <div className="shortcuts-card" role="dialog" aria-label="Keyboard shortcuts">
          <div className="shortcuts-head">
            <h2>Keyboard shortcuts</h2>
            <button type="button" className="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          <dl>
            {KEYS.map(([keys, what]) => (
              <div key={what}>
                <dt>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
