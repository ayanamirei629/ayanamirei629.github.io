import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Github, Linkedin, MessageCircle, Instagram, MapPin } from 'lucide-react';

const links = [
  { icon: Github, href: 'https://github.com/ayanamirei629', label: 'GitHub' },
  { icon: Linkedin, href: 'https://linkedin.com/in/yinggehu/', label: 'LinkedIn' },
  { icon: MessageCircle, href: 'https://wa.me/16478601462', label: 'WhatsApp' },
  { icon: Instagram, href: 'https://instagram.com/craighooo', label: 'Instagram' },
];

export default function Contact() {
  const { t, i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  return (
    <section id="contact" className="closing-contact" aria-labelledby="contact-title">
      <div className="site-container">
        <p className="closing-label">{zh ? '保持联系' : 'Get in touch'}</p>
        <h2 id="contact-title">
          {zh ? '从一个想法，' : 'Good conversations'}<br />
          <em>{zh ? '开始交流。' : 'start with an idea.'}</em>
        </h2>
        <div className="closing-email">
          <a href="mailto:yhu893@uwo.ca">yhu893@uwo.ca <ArrowUpRight size={22} strokeWidth={1.6} aria-hidden="true" /></a>
          <a href="mailto:yingge.hu@alumni.utoronto.ca">yingge.hu@alumni.utoronto.ca</a>
        </div>
        <nav className="closing-links" aria-label={zh ? '社交平台' : 'Social profiles'}>
          {links.map(({ icon: Icon, href, label }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer">
              <Icon size={17} strokeWidth={1.5} aria-hidden="true" />{label}
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          ))}
        </nav>
        <div className="closing-details">
          <p><MapPin size={14} strokeWidth={1.6} aria-hidden="true" />{t('hero.location')}</p>
          <a href="tel:+16478601462">+1 647-860-1462</a>
          <p>{zh ? '微信' : 'WeChat'}&nbsp; Followtherabbit411</p>
        </div>
      </div>
    </section>
  );
}
