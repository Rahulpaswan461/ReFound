import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fontsReady } from './fonts';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/*
  All page motion lives here. The rules:
  - Everything is readable without it: CSS shows the finished state, and
    motion only plays from a start state it sets itself.
  - Nothing runs for people who ask for reduced motion.
  - Each thing moves once. No loops, no scroll-scrubbed parallax.
*/
export function useSiteMotion() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      heroEntrance();
      scrollReveals();
      doneFolder();
      keepCalendar();
      foldDown();
      closingTabs();
      // Fonts change line heights, so re-measure trigger points once they're in.
      fontsReady.then(() => ScrollTrigger.refresh());
    });
    return () => mm.revert();
  });
}

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);

/* The headline rises in, the browser tile slides up and the paper bookmarks
   drop onto the pile and settle at their angles. Plays once the fonts are in. */
function heroEntrance() {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
  tl.from('.hero h1 .line', { yPercent: 55, autoAlpha: 0, duration: 0.9, stagger: 0.12 })
    .from(['.hero .lede', '.hero-copy .btn'], { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.1 }, 0.35)
    .from('.still .tile', { y: 80, autoAlpha: 0, duration: 1.1, ease: 'expo.out' }, 0.2)
    .from(
      '.still .paper',
      {
        y: (i: number) => -180 - i * 40,
        rotation: (i: number) => [12, -14, 16, -10][i % 4],
        autoAlpha: 0,
        duration: 1.15,
        stagger: 0.11,
        ease: 'back.out(1.15)',
      },
      0.45,
    );
  fontsReady.then(() => tl.play());
}

/* Section content fades up as it scrolls in, in small groups, so long pages
   arrive a piece at a time instead of all at once. */
function scrollReveals() {
  const groups = [
    '.demo-head > *',
    '.flow-head',
    '.step',
    '.followup',
    '.outcome',
    '.tabs-compare figure',
    '.facts li',
    '.ledger > *',
    '.library-shot',
    '.privacy-cols > *',
    '.next-art',
    '.next-copy',
    '.faq-list details',
    '.final h2 .line, .final .btn, .final .fine',
  ];
  for (const sel of groups) {
    const els = gsap.utils.toArray<HTMLElement>(sel);
    if (!els.length) continue;
    // Opacity only, never visibility: waiting content stays in the Tab order,
    // and tabbing to it scrolls it into view, which plays its reveal.
    gsap.set(els, { opacity: 0, y: 28 });
    ScrollTrigger.batch(els, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.85, stagger: 0.09, ease: 'power3.out', overwrite: true }),
    });
  }
}

/* "Done with it": the bookmark lifts out of its folder and drops into
   "ReFound – Done", which then glows briefly. */
function doneFolder() {
  const tree = $('.tree');
  if (!tree) return;
  const rows = tree.querySelectorAll<HTMLElement>('li');
  const [, from, done, landed] = rows;
  const chip = landed?.querySelector<HTMLElement>('.chip-orange');
  if (!from || !done || !chip) return;

  gsap.set(chip, { autoAlpha: 0 });
  ScrollTrigger.create({
    trigger: tree,
    start: 'top 72%',
    once: true,
    onEnter: () => {
      // Measure now, not at load: fonts and layout have settled by this point.
      const range = document.createRange();
      range.selectNodeContents(from);
      const src = range.getBoundingClientRect();
      const dst = chip.getBoundingClientRect();
      const dx = src.right + 14 - dst.left;
      const dy = src.top + src.height / 2 - (dst.top + dst.height / 2);

      gsap
        .timeline({ delay: 0.5 })
        .fromTo(chip, { x: dx, y: dy, autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: 0.35 })
        .to(chip, { y: dy - 10, rotation: -3, duration: 0.3, ease: 'power2.out' })
        .to(chip, { x: 0, y: 0, rotation: 0, duration: 0.9, ease: 'power3.inOut' })
        .fromTo(
          done,
          { backgroundColor: 'rgba(255, 90, 31, 0.16)' },
          { backgroundColor: 'rgba(255, 90, 31, 0)', duration: 1.2, ease: 'power1.out', clearProps: 'backgroundColor', immediateRender: false },
          '-=0.2',
        );
    },
  });
}

/* "Keep for later": the next three weeks fill in, then the return day lands. */
function keepCalendar() {
  const cal = $('.calendar');
  if (!cal) return;
  const days = cal.querySelectorAll('i');
  const back = cal.querySelector('.back');
  gsap.set(days, { scale: 0.3, autoAlpha: 0 });
  ScrollTrigger.create({
    trigger: cal,
    start: 'top 80%',
    once: true,
    onEnter: () => {
      const tl = gsap.timeline({ delay: 0.3 });
      tl.to(days, { scale: 1, autoAlpha: 1, duration: 0.35, stagger: 0.022, ease: 'back.out(2)' });
      if (back) tl.fromTo(back, { scale: 1 }, { scale: 1.35, duration: 0.25, yoyo: true, repeat: 1, ease: 'power2.out' }, '-=0.1');
    },
  });
}

/* "It stays out of your way": after you act on a pick, the full card folds
   down into a single line. */
function foldDown() {
  const fold = $('.ntm-fold');
  const line = $('.ntm-line');
  if (!fold || !line) return;

  gsap.set(fold, { visibility: 'visible' });
  gsap.set(line, { autoAlpha: 0 });
  gsap
    .timeline({ scrollTrigger: { trigger: fold, start: 'top 70%', once: true }, delay: 1.1 })
    .to(fold.children, { autoAlpha: 0, duration: 0.3 })
    .to(fold, { height: () => line.offsetHeight, duration: 0.7, ease: 'power3.inOut' }, '<0.1')
    .to(line, { autoAlpha: 1, duration: 0.3 }, '-=0.15')
    .set(fold, { autoAlpha: 0 });
}

/* A few paper bookmarks drop in behind "Your saves are waiting." */
function closingTabs() {
  const papers = gsap.utils.toArray<HTMLElement>('.final-papers .paper');
  if (!papers.length) return;
  gsap.set(papers, { y: (i: number) => -260 - i * 60, rotation: (i: number) => [-16, 14, -10][i % 3], autoAlpha: 0 });
  ScrollTrigger.create({
    trigger: '.final',
    start: 'top 75%',
    once: true,
    onEnter: () =>
      gsap.to(papers, { y: 0, rotation: 0, autoAlpha: 1, duration: 1.2, stagger: 0.14, ease: 'back.out(1.1)' }),
  });
}
