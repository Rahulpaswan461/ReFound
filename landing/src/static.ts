/*
  Entry for the plain pages (privacy policy, page not found): the same fonts,
  styles and sticky bar as the landing page, without React.
*/
import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/dm-sans';
import './styles.css';
import './sections.css';
import './doc.css';
import './fonts';
import { STORE_URL } from '../../src/shared/links';

// One source for the store link: the HTML carries a copy so it works without
// JavaScript, and this keeps it in step with src/shared/links.ts.
for (const a of document.querySelectorAll<HTMLAnchorElement>('[data-store]')) a.href = STORE_URL;

const nav = document.querySelector('.nav');
const update = () => nav?.classList.toggle('is-scrolled', window.scrollY > 8);
update();
window.addEventListener('scroll', update, { passive: true });
