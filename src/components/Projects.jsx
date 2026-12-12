import { useTranslation } from 'react-i18next';
import { ArrowUpRight, ShieldCheck, Activity, Route, ArrowRight } from 'lucide-react';
import SectionWrapper from './SectionWrapper';
import ResearchSpotlight from './ResearchSpotlight';
import ProjectFigure from './ProjectFigure';
import PaperPerformance from './PaperPerformance';

export default function Projects() {
  const { t, i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  const items = t('projects.items', { returnObjects: true });
  const base = import.meta.env.BASE_URL;
  const [quant, privacy, database, mri, sleep, gis] = ['quant', 'privacy', 'database', 'mri', 'sleep', 'gis'].map(id => items.find(item => item.id === id));
  const tags = item => <div className="project-tags">{item.tech?.split(', ').slice(0, 3).map(tech => <span key={tech}>{tech}</span>)}</div>;

  return (
    <SectionWrapper id="projects" title={zh ? '精选研究与项目' : 'Selected work'} action={<a href={`${base}${quant.link}`} className="text-link">{quant.linkLabel}<ArrowUpRight size={16} /></a>}>
      <ResearchSpotlight />
      <article id="quant-project" data-guide-topic="quant" className="project-feature">
        <div className="project-feature-copy">
          <p className="eyebrow">{zh ? '重点项目 / 量化研究' : 'FEATURED / QUANTITATIVE RESEARCH'}</p>
          <h3>{quant.name}</h3>
          <p className="project-description">{quant.shortDesc || quant.desc}</p>
          {tags(quant)}
          <div className="quant-current"><span className="status-dot" /><div><strong>{zh ? '互动个股监测' : 'Interactive stock monitor'}</strong><p>{quant.desc}</p></div></div>
          <a className="text-link" href={`${base}${quant.link}`}>{zh ? '从 AA 开始查看行情' : 'Explore AA and other symbols'}<ArrowUpRight size={17} /></a>
        </div>
        <PaperPerformance />
      </article>
      <div className="project-pair">
        <article id="database-project" data-guide-topic="database" className="project-card">
          <ProjectFigure label={zh ? '研究领域：eBPF网络追踪、TiDB事务、CloudLab基础设施' : 'Research areas: eBPF network tracing, TiDB transactions, CloudLab infrastructure'} />
          <div className="project-card-copy"><p className="eyebrow">{database.tag}</p><h3>{database.name}</h3><p className="project-description">{database.shortDesc || database.desc}</p>{tags(database)}<details className="detail-disclosure"><summary>{zh ? '研究细节' : 'Research details'}</summary><p>{database.desc}</p></details></div>
        </article>
        <article id="imaging-project" data-guide-topic="imaging" className="project-card">
          <ProjectFigure imaging label={zh ? 'MRI研究包含影像去噪与可解释分类两个方向' : 'MRI research spans image denoising and explainable classification'} />
          <div className="project-card-copy"><p className="eyebrow">{mri.tag}</p><h3>{mri.name}</h3><p className="project-description">{mri.shortDesc || mri.desc}</p>{tags(mri)}<a href="#publications" className="text-link">{zh ? '阅读研究报告' : 'Read the papers'}<ArrowUpRight size={16} /></a></div>
        </article>
      </div>
      <div className="other-projects">
        {[privacy, sleep, gis].map((item, i) => {
          const Icon = [ShieldCheck, Activity, Route][i];
          return <article className="other-project" key={item.name}><Icon size={21} /><div><h3>{item.name}</h3><p>{item.shortDesc || item.desc}</p></div>{i === 0 && <a href="#paper" className="text-link" aria-label={zh ? '查看隐私研究论文' : 'View privacy research paper'}><ArrowRight size={20} /></a>}</article>;
        })}
      </div>
    </SectionWrapper>
  );
}
