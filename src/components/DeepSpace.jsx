import { useEffect, useRef } from 'react';
import { useMotionPause } from '../useMotionPause';
import GravityWell from './GravityWell';
import './DeepSpace.css';

const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
const chapters = ['projects', 'paper', 'quant-project', 'database-project', 'news', 'experience',
  'education', 'publications', 'skills', 'activity', 'personal', 'reading', 'contact'];

// Each chapter is a camera stop in the same sky. Read geometry only on
// resize or disclosure changes. Scroll moves composited layers, never text.
export default function DeepSpace() {
  const root = useRef(null);
  const [paused] = useMotionPause();
  useEffect(() => {
    const scene = root.current;
    const planet = scene.querySelector('.limb-plane');
    const near = scene.querySelector('.near-stars');
    const far = scene.querySelector('.far-stars');
    const light = scene.querySelector('.light-path');
    const well = scene.querySelector('.gravity-well');
    const dawn = scene.querySelector('.dawn');
    const rail = scene.querySelector('.progress-line');
    const elements = chapters.map(id => document.getElementById(id));
    let stops, h, end, narrow, frame = 0, primed = false;
    const seen = new Set();
    const move = (el, transform) => {
      if (el.style.transform !== transform) el.style.transform = transform;
    };
    const reveal = (el, opacity) => {
      // A single alpha step primes the GPU paint cache on idle. Once visited,
      // a layer can disappear completely until it comes back into view.
      if (opacity > .004) seen.add(el);
      const value = (primed && !seen.has(el) ? .004 : clamp(opacity)).toFixed(3);
      if (el.style.opacity !== value) el.style.opacity = value;
    };
    const pose = (el, x, y, scale, roll = 0) => move(el,
      'translate3d(' + x.toFixed(2) + 'vw,' + y.toFixed(2) + 'vh,0) scale(' +
      scale.toFixed(3) + ') rotate(' + roll.toFixed(2) + 'deg)');
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const depth = y / h;
      const {
        projects, paper, 'quant-project': quant, 'database-project': database, news,
        experience: work, education, publications, skills, activity, personal, reading, contact,
      } = stops;
      const passage = (start, finish) => smooth((y - start) / Math.max(10, finish - start));
      const approach = passage(0, paper);
      const leave = passage(paper, quant);
      const returnToView = passage(database, news);
      const traverse = passage(news, work);
      const rise = passage(work + .3*h, education);
      const spin = passage(education, skills);
      const drift = passage(publications, personal);
      const lift = passage(personal, reading);
      const ending = passage(reading, Math.min(end,contact));
      const planetLight = approach * (1 - .92*leave + .70*returnToView) * (1-traverse);
      const wellLight = passage(news + .4*h, work) * (1-.68*rise) * (1-passage(publications, skills));
      const intro = smooth(depth * 4.5) * (1-passage(.48*projects, projects+.16*h));
      const afterglow = passage(publications, skills) * (1-ending);
      if (!paused) {
        if (planetLight) {
          const scale = 1 + .40*leave - .60*returnToView + .72*traverse;
          const dx = (narrow ? 6 : -3) + 15*leave - 6*returnToView + 18*traverse;
          const dy = (narrow ? 0 : 3) + 46*(1-approach) - 4*leave - 15*returnToView + 21*traverse;
          pose(planet, dx, dy, scale);
        }
        if (wellLight || (primed && !seen.has(well))) pose(well, -29 + 62*rise, 19 - 26*rise + 5*spin, .88 + .62*rise + .3*spin, -7 + 40*rise + 70*spin);
        if (intro || (primed && !seen.has(light))) pose(light, 0, -depth * 17, 1);
        if (afterglow) pose(light, 14 - 24*drift, 6 - 34*drift + 12*lift, 1.39 + .22*drift, -8 + 30*drift);
        // One full tile of padding keeps both star layers seamless at wraparound.
        move(near, 'translate3d(0,' + (-y * .22 % 644).toFixed(1) + 'px,0)');
        move(far, 'translate3d(0,' + (-y * .061 % 572).toFixed(1) + 'px,0)');
      }
      // Keep the illuminated edge a fixed distance above the footer, even
      // as the height of the page changes with language or open disclosures.
      const remaining = Math.max(0,end-y);
      if (remaining < h) move(dawn, 'translate3d(0,' + remaining.toFixed(1) + 'px,0)');
      reveal(dawn, 1 - smooth(remaining / h));
      reveal(planet, planetLight * (narrow ? .38 : 1));
      reveal(well, wellLight * (narrow || paused ? .36 : 1));
      reveal(light, intro + afterglow * (.29 + .17*passage(activity,personal) - .26*lift));
      move(rail, 'scaleX(' + clamp(y/end).toFixed(4) + ')');
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    const measure = () => {
      h = window.innerHeight;
      end = Math.max(1,document.documentElement.scrollHeight - h);
      narrow = window.innerWidth <= 760;
      const offset = window.scrollY - .23*h;
      stops = Object.fromEntries(elements.map(el => [el.id, el.getBoundingClientRect().top + offset]));
      queue();
    };
    const resize = new ResizeObserver(measure);
    resize.observe(document.querySelector('main'));
    const observe = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.toggleAttribute('data-visible', entry.isIntersecting);
    }, { rootMargin: '100px 0px' });
    observe.observe(document.querySelector('.project-pair'));
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', measure);
    let idle;
    if (paused) {
      [near, far, light, planet, well].forEach(el => el.style.removeProperty('transform'));
    } else if ('requestIdleCallback' in window && !navigator.connection?.saveData) {
      idle = window.requestIdleCallback(() => {
        primed = true;
        queue();
      });
    }
    measure();
    return () => {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', measure);
      resize.disconnect();
      observe.disconnect();
    };
  }, [paused]);
  return <div ref={root} aria-hidden="true">
    <div className="skyscape">
      <div className="far-stars" />
      <div className="limb-plane">
        <div className="limb-photo" />
        <svg viewBox="0 0 1536 1024" fill="none" className="planet-lines">
          <g transform="rotate(-18 1224 530)">
            <ellipse cx="1224" cy="530" rx="493" ry="101" stroke="#dbb375" strokeOpacity=".38" strokeWidth=".9" />
            <ellipse cx="1224" cy="530" rx="515" ry="108" stroke="#deb77e" strokeOpacity=".35" strokeDasharray="2 11" />
            <ellipse cx="1224" cy="530" rx="458" ry="83" stroke="#d7b47d" strokeOpacity=".24" />
            <circle cx="765" cy="567" r="4" fill="#ffe0a7" />
            <circle cx="765" cy="567" r="10" stroke="#ffd4a6" strokeOpacity=".48" />
          </g>
          <g className="polar-scale">
            <circle cx="1224" cy="530" r="281" stroke="#cfe9ff" strokeOpacity=".45" strokeWidth="6" strokeDasharray="1 12" />
            <circle cx="1224" cy="530" r="292" stroke="#cfe9ff" strokeOpacity=".23" strokeWidth="1" strokeDasharray="450 60 25 300" />
            <circle cx="1224" cy="530" r="335" stroke="#cfe9ff" strokeOpacity=".2" strokeWidth="1" strokeDasharray="160 90 530 1300" />
          </g>
        </svg>
      </div>
      <div className="near-stars" />
      <svg viewBox="0 0 1600 720" preserveAspectRatio="none" className="light-path" fill="none">
        <defs>
          <linearGradient id="photon-stream" x1="0" x2="1">
            <stop stopColor="#be7544" stopOpacity="0" />
            <stop offset=".2" stopColor="#ffbe7b" stopOpacity=".62" />
            <stop offset=".55" stopColor="#ffe6bb" />
            <stop offset=".77" stopColor="#dfa365" stopOpacity=".76" />
            <stop offset="1" stopColor="#aaccff" stopOpacity="0"/>
          </linearGradient>
        </defs>
        <g stroke="url(#photon-stream)">
          {Array.from({length: 22}, (_,i) => <path key={i} opacity={i === 8 ? .95 : .11 + (i % 4)*.02} strokeWidth={i===8 ? 1.9 : .85}
            d={`M -70 ${75+i*14} C 520 ${780-i*18}, 975 ${200+i*12}, 1720 ${120-i*15}`} />)}
          <path d="M -100 90 C 530 740 1090 190 1660 0" strokeDasharray="1 11" strokeWidth="2" opacity=".46"/>
        </g>
      </svg>
      <GravityWell />
      <div className="dawn"><i /></div>
    </div>
    <div className="progress-line"/>
  </div>;
}
