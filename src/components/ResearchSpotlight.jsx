import { useTranslation } from 'react-i18next';
import { ArrowUpRight, GitBranch } from 'lucide-react';
import { paper } from '../data/researchUpdates';

export default function ResearchSpotlight() {
  const { i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  return <article id="paper" data-guide-topic="paper" className="paper-spotlight">
    <div className="paper-copy">
      <div className="paper-meta">
        <span className="eyebrow">{zh ? '第一作者 · 数据隐私' : 'First author · Data privacy'}</span>
        <span className="research-badge">{zh ? 'EDBT 2027 · 修订中' : 'EDBT 2027 · In revision'}</span>
      </div>
      <h3>{paper.title}</h3>
      <p className="paper-authors"><strong>Yingge Hu</strong> · Gautham Ramesh Babu · Mostafa Milani</p>
      <p className="project-description">{zh ? '合成数据时，每条记录都必须把票投给唯一的候选项吗？我们提出 BF-Soft，让相近的候选项按距离分享一票。在保护范围较窄的数值策略下，隐私要求较强时，软投票降低了误差；要求较弱时，硬投票表现更好。' : 'What if a record could split its vote between nearby candidates? Our method, BF-Soft, reduced error under strong privacy constraints for narrow numeric policies. Hard voting worked better when those constraints were weaker.'}</p>
      <div className="paper-links">
        <a className="text-link" href={paper.repository} target="_blank" rel="noopener noreferrer">
          <GitBranch size={16} />{zh ? '论文与复现代码' : 'Paper & code'}<ArrowUpRight size={16} />
        </a>
        <details className="detail-disclosure">
          <summary>{zh ? '方法细节' : 'How it works'}</summary>
          <p>{zh ? 'BF-Soft 用温度控制票数分布的平滑程度。我们推导出的紧致敏感度界只取决于策略图跨度和温度，与候选项数量无关。' : 'A temperature parameter controls how widely the vote spreads. We derived a tight sensitivity bound that depends on the reach of the policy graph and the temperature, independently of the number of candidates.'}</p>
        </details>
      </div>
    </div>
  </article>;
}
