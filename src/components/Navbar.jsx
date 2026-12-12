import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Globe, Menu, X } from 'lucide-react';
import './Navbar.css';

const links = [
  ['about', 'About', '关于'],
  ['projects', 'Research', '研究'],
  ['experience', 'Experience', '经历'],
  ['reading', 'Reading', '阅读'],
  ['contact', 'Contact', '联系'],
];

const sectionGroups = {
  news: 'projects',
  education: 'experience',
  publications: 'projects',
  skills: 'experience',
  activity: 'experience',
  personal: 'experience',
};

function OrbitMark() {
  return (
    <svg className="horizon-mark" width="42" height="36" viewBox="0 0 42 36" fill="none" aria-hidden="true">
      <g transform="rotate(-19 21 18)" stroke="currentColor" strokeLinecap="round">
        <path d="M10.5 16.6a10.6 10.6 0 0 1 21 0" strokeWidth="1.7" />
        <path d="M11.5 22.6a10.6 10.6 0 0 0 19 0" strokeWidth="1.35" />
        <path d="M10.7 15.2C-7.2 18.1 4 21.2 20.9 21.2s28.3-3.1 10.4-6" strokeWidth="1.45" />
        <path d="M5 18c8.5 1.2 20.9.9 31.5-.6" strokeWidth=".8" />
      </g>
    </svg>
  );
}

export default function Navbar() {
  const { i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('about');
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    const main = document.getElementById('main-content');
    let starts = [];
    let bottom = Infinity;
    let lastId;
    let lastScrolled;

    // Keep scroll work to a position lookup. Recalculate only on layout changes,
    // including when the lower sections load or a disclosure is expanded.
    const update = () => {
      const y = window.scrollY;
      const id = y > 0 && y >= bottom ? 'contact' : starts.find(section => y >= section.start)?.id || 'about';
      const raised = y > 24;
      if (id !== lastId) {
        lastId = id;
        setActive(id);
      }
      if (raised !== lastScrolled) {
        lastScrolled = raised;
        setScrolled(raised);
      }
    };
    const measure = () => {
      const offset = window.scrollY - window.innerHeight * .35;
      starts = Array.from(main.querySelectorAll('section[id]'), section => ({
        id: sectionGroups[section.id] || section.id,
        start: section.getBoundingClientRect().top + offset,
      })).reverse();
      bottom = document.documentElement.scrollHeight - window.innerHeight - 8;
      update();
    };
    const layout = new ResizeObserver(measure);
    layout.observe(main);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      layout.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', update);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = event => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      toggleRef.current?.focus();
    };
    const closeOutside = event => {
      if (!menuRef.current?.contains(event.target)) setMobileOpen(false);
    };
    const wide = window.matchMedia('(min-width: 1024px)');
    const closeMenu = () => setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    wide.addEventListener('change', closeMenu);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      wide.removeEventListener('change', closeMenu);
    };
  }, [mobileOpen]);

  const renderLinks = () => links.map(([id, en, cn]) => (
    <a key={id} href={'#' + id} className="horizon-link" aria-current={active === id ? 'location' : undefined} onClick={() => setMobileOpen(false)}>
      {zh ? cn : en}
    </a>
  ));
  return (
    <header ref={menuRef} className="horizon-header" data-raised={scrolled || mobileOpen}>
      <a href="#main-content" className="horizon-skip" onClick={() => setMobileOpen(false)}>{zh ? '跳至正文' : 'Skip to content'}</a>
      <nav className="site-container horizon-nav" aria-label={zh ? '主导航' : 'Main navigation'}>
        <a href="#about" className="horizon-wordmark" aria-label={zh ? '胡英阁首页' : 'Yingge Hu home'} onClick={() => setMobileOpen(false)}>
          <OrbitMark /><span>yh<span>.</span></span>
        </a>
        <div className="horizon-links">{renderLinks()}</div>
        <div className="horizon-actions">
          <button className="horizon-locale" onClick={() => i18n.changeLanguage(zh ? 'en' : 'zh')} aria-label={zh ? 'Switch to English' : '切换至中文'} lang={zh ? 'en' : 'zh'}>
            <Globe size={15} strokeWidth={1.6} aria-hidden="true" />{zh ? 'EN' : '中文'}
          </button>
          <a className="horizon-resume" href={import.meta.env.BASE_URL + 'files/Resume_YH.pdf?v=6897be4d'} target="_blank" rel="noopener noreferrer" onClick={() => setMobileOpen(false)}>
            {zh ? '简历' : 'Résumé'}<ArrowUpRight size={16} strokeWidth={1.7} aria-hidden="true" />
          </a>
          <button ref={toggleRef} className="horizon-menu menu-toggle" aria-label={mobileOpen ? (zh ? '关闭菜单' : 'Close menu') : (zh ? '打开菜单' : 'Open menu')} aria-expanded={mobileOpen} aria-controls="mobile-navigation" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
          </button>
        </div>
      </nav>
      <nav id="mobile-navigation" hidden={!mobileOpen} className="horizon-drawer site-container" aria-label={zh ? '移动导航' : 'Mobile navigation'}>
        {renderLinks()}
      </nav>
    </header>
  );
}
