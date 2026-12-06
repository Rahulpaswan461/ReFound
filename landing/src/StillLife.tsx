import { HERO_BOOKMARK } from './bookmark';

/*
  The product in a browser frame, with paper bookmark tabs standing behind it.
  Every tab is plain HTML: a notched ribbon with a folded corner. Decorative,
  so it is hidden from assistive tech; the demo below tells the same story.
*/
export function StillLife() {
  return (
    <div className="still" aria-hidden="true">
      <div className="paper paper-kraft">
        <span>Read later</span>
      </div>
      <div className="paper paper-sage">
        <span>Recipes</span>
      </div>

      <div className="tile">
        <div className="tile-bar">
          <i />
          <i />
          <i />
          <span className="tile-tab">New Tab</span>
        </div>
        <img src="./refound-newtab.png" alt="" width="2560" height="1600" />
      </div>

      <div className="paper paper-cream">
        <span>Design</span>
      </div>
      <div className="paper paper-orange">
        <span>{HERO_BOOKMARK.title}</span>
      </div>
    </div>
  );
}
