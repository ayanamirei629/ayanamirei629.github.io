import { useTranslation } from 'react-i18next';
import snapshot from '../data/paperSnapshot.json';

// The source stores percentages, e.g. 2.66 for a 2.66% price effect.
const percent = value => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
const values = snapshot.map(([, value]) => value);
const low = Math.min(0, ...values);
const high = Math.max(0, ...values);
const yAt = value => 138 - (value - low) * 102 / (high - low || 1);
const chart = snapshot.map(([date, value], i) => ({
  date, value, x: 46 + i * 368 / Math.max(1, snapshot.length - 1), y: yAt(value),
}));
const points = chart.map(p => `${p.x},${p.y}`).join(' ');
const first = chart[0];
const last = chart.at(-1);

export default function PaperPerformance() {
  const { i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  if (!last) return null;
  const day = new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const label = chart.map(p => `${p.date} ${percent(p.value)}`).join(', ');

  return <div id="p8-performance" className="paper-performance">
    <div className="performance-header">
      <span className="status-dot" style={{ background: 'var(--warm)' }} />
      <span>{zh ? 'P8 / 模拟交易暂停' : 'P8 / PAPER TRADING PAUSED'}</span>
      <span>{zh ? '持仓快照' : 'HOLDINGS'}</span>
    </div>
    <div className="performance-value">
      <strong>{percent(last.value)}</strong>
      <span>{zh ? '固定持仓的价格变动影响，按期初总名义金额计算' : 'Price effect as a share of initial gross notional'}</span>
    </div>
    <svg viewBox="0 0 460 185" role="img" aria-label={label}>
      <line x1={first.x} x2={last.x} y1={yAt(0)} y2={yAt(0)} stroke="#ffffff40" strokeDasharray="3 5" />
      <polygon points={`${first.x},${yAt(0)} ${points} ${last.x},${yAt(0)}`} fill="#67d5b7" fillOpacity=".095" />
      <polyline points={points} fill="none" stroke="#76d8bd" strokeWidth="2" strokeLinejoin="round" />
      {chart.map((p, i) => <g key={p.date}>
        <title>{`${p.date} · ${percent(p.value)}`}</title>
        <circle cx={p.x} cy={p.y} r={p === last ? 5 : 3.5} fill={p === last ? '#edb879' : '#c5e6d6'} />
        {(p === last || (i % Math.ceil(chart.length / 5) === 0 && last.x - p.x > 80)) && <g textAnchor="middle" fontSize="15">
          <text x={p.x} y={p.y - 15} fill="#d7e6e2">{percent(p.value)}</text>
          <text x={p.x} y="169" fill="#a2b8b0">{day.format(new Date(p.date))}</text>
        </g>}
      </g>)}
    </svg>
    <div className="performance-footer">
      <div><span>{zh ? '基准收盘日' : 'Baseline close'}</span><strong>{first.date}</strong></div>
      <div><span>{zh ? '最近收盘日' : 'Latest close'}</span><strong>{last.date}</strong></div>
    </div>
    <p>{zh ? '模拟股票及 ETF 持仓数量固定，仅计价格变化，排除交易、现金、费用和期权。此数字不代表账户收益率。' : 'Stock and ETF quantities stay fixed. The calculation excludes trades, cash, fees and options. This figure does not measure account returns.'}</p>
  </div>;
}
