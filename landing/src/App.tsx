import { useEffect, useState } from 'react';
import { ComingNext, Faq, FinalCall, Footer } from './Closing';
import { Demo } from './Demo';
import { AfterReading, HowItWorks, Library, MoreTime, Privacy, Quiet } from './Flow';
import { STORE_URL } from './site';
import { useSiteMotion } from './motion';
import { StillLife } from './StillLife';

function Nav() {
  // The bar is see-through at the top of the page and gets its paper backing
  // once the page scrolls under it.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header className={scrolled ? 'nav is-scrolled' : 'nav'}>
      <a className="brand" href="./" aria-label="ReFound home">
        <img src="./logo.png" alt="" width="30" height="30" />
        <span>ReFound</span>
      </a>
      <nav aria-label="Main">
        <a className="nav-link" href="#how-it-works">
          How it works
        </a>
        <a className="nav-link" href="#privacy">
          Privacy
        </a>
        <a className="btn btn-small" href={STORE_URL} data-cta="nav">
          Add to Chrome
        </a>
      </nav>
    </header>
  );
}

export function App() {
  useSiteMotion();
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">
              <span className="line">You saved it.</span>
              <span className="line line-two">Find it again.</span>
            </h1>
            <p className="lede">
              ReFound brings a few forgotten bookmarks back to your new tab
              each day, and keeps out of the way the rest of the time.
            </p>
            <a className="btn btn-large" href={STORE_URL} data-cta="hero">
              Add to Chrome
            </a>
          </div>
          <StillLife />
        </section>
        <Demo />
        <HowItWorks />
        <AfterReading />
        <Quiet />
        <MoreTime />
        <Library />
        <Privacy />
        <ComingNext />
        <Faq />
        <FinalCall />
      </main>
      <Footer />
    </>
  );
}
