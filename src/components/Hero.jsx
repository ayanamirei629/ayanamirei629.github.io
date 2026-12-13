import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowDownRight, Github, Linkedin, Mail, Maximize, Pause, Play } from 'lucide-react';
import BlackHoleBackground from './BlackHoleBackground';
import { useMotionPause } from '../useMotionPause';
import './Hero.css';

const social = [
  ['GitHub', Github, 'https://github.com/ayanamirei629'],
  ['LinkedIn', Linkedin, 'https://linkedin.com/in/yinggehu/'],
  ['Email', Mail, 'mailto:yhu893@uwo.ca'],
];

export default function Hero() {
  const { i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  const base = import.meta.env.BASE_URL;
  const [paused, setPaused] = useMotionPause();
  const [immersive, setImmersive] = useState(false);
  const enterRef = useRef(null);
  const motionLabel = paused ? (zh ? '播放动效' : 'Play motion') : (zh ? '暂停动效' : 'Pause motion');
  const enterLabel = zh ? '进入黑洞沉浸视图' : 'Explore the black hole';
  return (
    <section id="about" className="hero" aria-labelledby="hero-title">
      <BlackHoleBackground immersive={immersive} onExit={() => {
        setImmersive(false);
        requestAnimationFrame(() => enterRef.current?.focus({ preventScroll: true }));
      }} />
      <div className="site-container hero-main">
        <div className="hero-copy">
          <p className="hero-kicker">{zh ? '计算机科学研究者 · 数据工程师' : 'Researcher & Data Engineer'}</p>
          <h1 id="hero-title">{zh ? '胡英阁' : <>Yingge <em>Hu</em></>}<span>.</span></h1>
          <p className="hero-bio">{zh
            ? '我研究如何保护数据隐私，并为机器学习和量化研究构建可靠的数据系统。'
            : 'I study data privacy and build systems for machine learning and quantitative research.'}</p>
          <div className="hero-identity">
            <img src={base + 'avatar-96.webp'} srcSet={base + 'avatar-144.webp 3x'} alt="" width="42" height="42" />
            <ul className="hero-degrees">
              <li>
                <p>{zh ? '计算机科学硕士' : 'MSc in Computer Science'}</p>
                <span>{zh ? '韦仕敦大学 · 加拿大' : 'Western University · Canada'}</span>
              </li>
              <li>
                <p>{zh ? '计算机工程学士' : 'BASc in Computer Engineering'}</p>
                <span>{zh ? '多伦多大学 ECE · 加拿大' : 'U of T ECE · Canada'}</span>
              </li>
            </ul>
          </div>
          <div className="hero-actions">
            <a className="hero-primary" href="#projects">{zh ? '探索研究成果' : 'Explore my work'}<ArrowDownRight size={19} strokeWidth={1.8} /></a>
            <div className="hero-socials">
              {social.map(([name, Icon, href]) => (
                <a key={name} href={href} title={zh && name === 'Email' ? '邮件联系' : name} aria-label={zh && name === 'Email' ? '邮件联系' : name}
                  {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  <Icon size={20} strokeWidth={1.55} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="site-container hero-footer">
        <a className="hero-scroll" href="#projects"><ArrowDown size={16} strokeWidth={1.5} />{zh ? '向下探索' : 'Scroll to explore'}</a>
        <div className="hero-scene-controls">
          <button type="button" ref={enterRef} onClick={() => setImmersive(true)} className="scene-expand" title={enterLabel} aria-label={enterLabel} aria-haspopup="dialog">
            <Maximize size={15} strokeWidth={1.5} /><span>{zh ? '沉浸探索' : 'Immersive view'}</span>
          </button>
          <span className="control-divider" />
          <button className="scene-pause" type="button" onClick={() => setPaused(!paused)} aria-label={motionLabel} title={motionLabel}>
            {paused ? <Play size={16} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
          </button>
        </div>
      </div>
    </section>
  );
}
