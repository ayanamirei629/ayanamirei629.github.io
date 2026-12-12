import { useLayoutEffect } from 'react';
import './i18n';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import News from './components/News';
import Education from './components/Education';
import Experience from './components/Experience';
import Projects from './components/Projects';
import Activity from './components/Activity';
import Publications from './components/Publications';
import Skills from './components/Skills';
import Personal from './components/Personal';
import Reading from './components/Reading';
import Contact from './components/Contact';
import Footer from './components/Footer';
import DeepSpace from './components/DeepSpace';
import ResearchGuide from './components/ResearchGuide';

export default function App() {
  useLayoutEffect(() => {
    // The browser may try to follow a fragment before React mounts its target.
    const hash = window.location.hash;
    const target = hash && document.getElementById(hash.slice(1));
    if (!target) return;
    target.scrollIntoView({ behavior: 'instant' });
    const initial = window.scrollY;
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled && hash === window.location.hash && Math.abs(window.scrollY - initial) < 2) {
        target.scrollIntoView({ behavior: 'instant' });
      }
    });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="site-root">
      <DeepSpace />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <div className="content-surface">
          <Projects />
          <News />
          <Experience />
          <Education />
          <Publications />
          <Skills />
          <Activity />
          <Personal />
          <Reading />
          <Contact />
        </div>
      </main>
      <Footer />
      <ResearchGuide />
    </div>
  );
}
