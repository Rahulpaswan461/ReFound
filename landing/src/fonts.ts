/*
  Resolves once the first screen's fonts have loaded, or after 1.2s at most,
  and reveals the page then (index.html hides it under `fonts-loading` and
  also reveals it after 1.2s whatever happens here). The hero entrance waits
  on this too, so it never plays behind a hidden page or in a fallback font.
*/
const FONTS = [
  '800 1em "Bricolage Grotesque Variable"',
  '400 1em "Instrument Serif"',
  '400 1em "DM Sans Variable"',
];

// The build also runs this file in Node to write the page's HTML; there are no fonts to wait for there.
export const fontsReady: Promise<void> = typeof document === 'undefined' ? Promise.resolve() : Promise.race([
  Promise.allSettled(FONTS.map((f) => document.fonts.load(f))),
  new Promise((resolve) => setTimeout(resolve, 1200)),
]).then(() => {
  document.documentElement.classList.remove('fonts-loading');
});
