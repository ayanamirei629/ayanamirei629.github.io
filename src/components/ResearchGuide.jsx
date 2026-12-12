import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Compass, Minus, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { guideCopy } from '../data/researchUpdates';
import { useMotionPause } from '../useMotionPause';
import './ResearchGuide.css';

const topics = ['intro', 'paper', 'quant', 'competition', 'experience', 'contact'];
const sections = { about: 'intro', projects: 'paper', news: 'experience', experience: 'experience', education: 'intro', publications: 'paper', skills: 'experience', activity: 'experience', personal: 'intro', reading: 'paper', contact: 'contact' };
const tones = { intro: 'gold', paper: 'teal', quant: 'teal', competition: 'gold', experience: 'blue', database: 'blue', imaging: 'violet', contact: 'gold' };
const compactQuery = '(max-width: 767px), (max-height: 540px)';
const character = import.meta.env.BASE_URL + 'guide/research-companion';

export default function ResearchGuide() {
  const { i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  const copy = guideCopy[zh ? 'zh' : 'en'];
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(() => window.matchMedia(compactQuery).matches);
  const [minimized, setMinimized] = useState(false);
  const [context, setContext] = useState('intro');
  const [selected, setSelected] = useState(null);
  const [paused, setPaused] = useMotionPause();
  const [speaking, setSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const launcherRef = useRef(null);
  const closeRef = useRef(null);
  const utteranceRef = useRef(null);
  const active = selected || context;
  const message = copy[active];
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  useEffect(() => {
    const main = document.querySelector('main');
    if (!main || !('IntersectionObserver' in window)) return undefined;

    // Observe a narrow band at reading height, including nested project cards.
    // Pixel margins keep this band vertical even on very wide screens.
    const selector = 'section[id], [data-guide-topic]';
    const visible = new Set();
    let observer;
    let height = 0;
    const observe = () => {
      if (height === window.innerHeight) return;
      height = window.innerHeight;
      observer?.disconnect();
      visible.clear();
      const top = Math.floor(height * .4);
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        let current;
        for (const el of visible) {
          if (el.dataset.guideTopic) {
            current = el.dataset.guideTopic;
            break;
          }
          current = sections[el.id] || current;
        }
        if (current && tones[current]) {
          setContext(current);
          if (document.documentElement.dataset.tone !== tones[current]) {
            document.documentElement.dataset.tone = tones[current];
          }
        }
      }, { rootMargin: `-${top}px 0px -${height - top - 2}px 0px` });
      main.querySelectorAll(selector).forEach(el => observer.observe(el));
    };
    observe();
    // Below-the-fold sections may mount after the guide.
    const changes = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(selector)) observer.observe(node);
          node.querySelectorAll(selector).forEach(el => observer.observe(el));
        }
        for (const node of record.removedNodes) {
          if (!(node instanceof Element)) continue;
          for (const el of visible) if (node.contains(el)) visible.delete(el);
        }
      }
    });
    changes.observe(main, { childList: true, subtree: true });
    window.addEventListener('resize', observe);
    return () => {
      observer?.disconnect();
      changes.disconnect();
      window.removeEventListener('resize', observe);
      delete document.documentElement.dataset.tone;
    };
  }, []);

  useEffect(() => {
    const mobile = window.matchMedia(compactQuery);
    const shrink = () => setCompact(mobile.matches);
    mobile.addEventListener('change', shrink);
    return () => mobile.removeEventListener('change', shrink);
  }, []);

  useEffect(() => {
    setSpeaking(false);
    setSpeechError(false);
    return () => {
      if (utteranceRef.current && canSpeak) {
        utteranceRef.current.onend = null;
        utteranceRef.current.onerror = null;
        window.speechSynthesis.cancel();
        utteranceRef.current = null;
      }
    };
  }, [active, zh, open, canSpeak]);

  useEffect(() => {
    if (!open) return undefined;
    const escape = event => {
      // Leave Escape to a focused navigation menu when the guide is not its target.
      if (event.key === 'Escape' && !document.querySelector('.menu-toggle[aria-expanded="true"]')) {
        setOpen(false);
        requestAnimationFrame(() => launcherRef.current?.focus());
      }
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [open]);

  const speak = () => {
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const utterance = new SpeechSynthesisUtterance(`${message.heading} ${message.body}`);
    utterance.lang = zh ? 'zh-CN' : 'en-CA';
    utterance.rate = zh ? .95 : 1;
    utterance.onend = () => { setSpeaking(false); utteranceRef.current = null; };
    utterance.onerror = event => { setSpeaking(false); setSpeechError(!['interrupted', 'canceled'].includes(event.error)); utteranceRef.current = null; };
    utteranceRef.current = utterance;
    setSpeechError(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };
  const toggleGuide = () => {
    if (open) {
      setOpen(false);
      launcherRef.current?.focus();
    } else {
      if (!compact) setMinimized(false);
      setOpen(true);
      requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    }
  };
  const minimize = () => {
    setOpen(false);
    setMinimized(true);
    requestAnimationFrame(() => launcherRef.current?.focus());
  };
  const followLink = event => {
    const target = document.querySelector(message.link);
    if (!target) return;
    event.preventDefault();
    setSelected(null);
    setOpen(false);
    history.replaceState(null, '', message.link);
    target.scrollIntoView({ behavior: paused || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };

  const small = compact || minimized;
  const launcherLabel = open ? (zh ? '收起研究向导' : 'Close research guide') : (zh ? '打开研究向导' : 'Open research guide');
  return <aside className={`research-guide ${small ? 'is-minimized' : ''} ${speaking ? 'is-speaking' : ''}`} aria-label={zh ? 'Craig 的网站向导' : 'Craig’s website guide'}>
    {open && <div className="guide-bubble" id="research-guide-panel" role="region" aria-labelledby="guide-heading">
      <div className="guide-header"><span><Compass size={15} />{zh ? 'Craig 的研究向导' : 'CRAIG’S RESEARCH GUIDE'}</span><button ref={closeRef} onClick={toggleGuide} aria-label={zh ? '收起对话' : 'Close conversation'}><X size={18} /></button></div>
      <p className="guide-context">{selected ? (zh ? '所选话题' : 'Selected topic') : (zh ? '当前章节' : 'On this page')}<span>{message.label}</span></p>
      <div className="guide-message" key={`${active}-${zh}`}><h2 id="guide-heading">{message.heading}</h2><p aria-live="polite">{message.body}</p></div>
      <a className="guide-action" href={message.link} onClick={followLink}>{message.action}<ArrowRight size={17} /></a>
      <div className="guide-topics" role="group" aria-label={zh ? '选择导览话题' : 'Choose a guide topic'}>{topics.map(topic => <button key={topic} aria-pressed={active === topic} onClick={() => setSelected(topic)}>{copy[topic].label}</button>)}</div>
      <div className="guide-utilities">
        <button onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? <Play size={14} /> : <Pause size={14} />}{paused ? (zh ? '恢复动效' : 'Motion on') : (zh ? '暂停动效' : 'Pause motion')}</button>
        {canSpeak && <button onClick={speak} aria-pressed={speaking}>{speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}{speaking ? (zh ? '停止朗读' : 'Stop') : (zh ? '朗读' : 'Read aloud')}</button>}
        {selected && <button onClick={() => setSelected(null)} title={zh ? '跟随当前页面' : 'Follow this page'}><Compass size={14} /><span>{zh ? '跟随' : 'Follow'}</span></button>}
      </div>
      {speechError && <p className="guide-speech-error" role="status">{zh ? '此浏览器暂时无法朗读，请阅读上方文字。' : 'Speech is unavailable in this browser. The summary is above.'}</p>}
    </div>}
    <div className="guide-character-wrap">
      <button ref={launcherRef} className={small ? 'guide-launcher' : 'guide-character'} aria-label={launcherLabel} aria-expanded={open} aria-controls={open ? 'research-guide-panel' : undefined} onClick={toggleGuide}>
        {small ? <Compass size={20} /> : <>
          <img src={`${character}-66.webp`} srcSet={`${character}-132.webp 2x, ${character}-198.webp 3x`} alt="" width="66" height="111" decoding="async" />
          <span className="guide-character-label">{zh ? '研究向导' : 'Research guide'}</span>
        </>}
      </button>
      {!small && <button className="guide-minimize" onClick={minimize} aria-label={zh ? '最小化向导' : 'Minimize guide'}><Minus size={15} /></button>}
    </div>
  </aside>;
}
