import { useEffect } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { closeFollowUp, keepForLater, putBack } from '../../core/actions';
import type { PickView } from '../../core/daily';
import { DONE_FOLDER_TITLE, markDone, moveBack } from '../../core/done';
import { displayDomain } from '../../sync/normalize';
import { announce, faviconUrl, useToast } from '../useApp';
import { shortcutBlocked } from './keys';

/** One line after a pick was opened: keep it for later, or be done with it. */
export function FollowUp({ pick }: { pick: PickView }) {
  const toast = useToast();
  const title = pick.title || displayDomain(pick.url);

  const keep = async () => {
    const previous = await keepForLater(pick.urlKey);
    announce();
    toast({
      text: "Kept. It'll come back in about three weeks.",
      undo: async () => {
        await putBack(pick.urlKey, previous);
        announce();
      },
    });
  };

  const done = async () => {
    try {
      const previous = await markDone(pick.urlKey);
      announce();
      toast({
        text: `Moved to ${DONE_FOLDER_TITLE}.`,
        undo: async () => {
          await moveBack(pick.urlKey, { previous });
          announce();
        },
      });
    } catch (error) {
      console.warn('ReFound: could not move bookmark', error);
      toast({ text: "Couldn't move that bookmark. Try again." });
    }
  };

  const close = async () => {
    await closeFollowUp(pick.urlKey);
    announce();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (shortcutBlocked(event)) return;
      const key = event.key.toLowerCase();
      if (key !== 'k' && key !== 'd') return;
      event.preventDefault();
      void (key === 'k' ? keep() : done());
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <section className="follow-up" aria-label="After reading">
      <span className="site"><img src={faviconUrl(pick.url)} alt="" width="16" height="16" /></span>
      <p>
        <small>You opened</small>
        <span title={title}>{title}</span>
      </p>
      <div className="follow-up-actions">
        <button type="button" className="chip" onClick={keep}>
          <RotateCcw size={15} aria-hidden="true" /> Keep for later
        </button>
        <button type="button" className="chip gold" onClick={done}>
          <Check size={15} aria-hidden="true" /> Done with it
        </button>
        <button type="button" className="icon-button" aria-label="Not now" title="Not now" onClick={close}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
