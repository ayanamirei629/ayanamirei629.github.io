import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpLeft, CalendarDays, Globe2, Info } from 'lucide-react';
import { initialLanguage, syncLanguage } from '../i18n/language';
import report from '../data/quantReport.json';
import { items } from '../data/monitorPrices.json';
import Monitor from './Monitor';
import Research from './Research';
import './report.css';

const sections = [
  ['monitor', 'Stock monitor', '个股监测'],
  ['market', 'S&P 500', '标普 500'],
  ['daily', 'Daily signals', '每日信号'],
  ['strategy', 'Strategies', '策略对比'],
  ['paper', 'P8 paper', 'P8 模拟盘'],
  ['macro', 'Macro', '宏观'],
  ['audit', 'Validation', '验证进度'],
];
const titles = {
  monitor: ['Stock', 'monitor', '个股监测'],
  market: ['Market', 'overview', '指数行情'],
  daily: ['Daily', 'signals', '每日信号'],
  strategy: ['Strategy', 'comparison', '策略对比'],
  paper: ['P8', 'paper portfolio', 'P8 模拟组合'],
  macro: ['Market', 'regimes', '市场状态'],
  audit: ['Forward', 'validation', '前瞻验证'],
};
const dates = {
  monitor: report.session, paper: report.session, daily: report.daily.date,
  strategy: report.strategy.date, audit: report.strategy.date, macro: report.macro.date,
  market: report.market.at(-1)[0],
};
const defaultTicker = items.find(x => x.ticker === 'AA')?.ticker || items[0].ticker;

function route() {
  const hash = location.hash.slice(1);
  const view = sections.some(([id]) => id === hash) ? hash : 'monitor';
  const ticker = items.find(x => x.ticker === hash.toUpperCase())?.ticker;
  return { view, ticker };
}

export default function Report() {
  const [language, setLanguage] = useState(initialLanguage);
  const [view, setView] = useState(() => route().view);
  const [ticker, setTicker] = useState(() => route().ticker || defaultTicker);
  const [showNotes, setShowNotes] = useState(false);
  const zh = language === 'zh';
  const title = titles[view];
  useEffect(() => {
    const change = () => {
      const next = route();
      setView(next.view);
      if (next.view === 'monitor') setTicker(next.ticker || defaultTicker);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    syncLanguage(language);
    const name = zh ? title[2] : title.slice(0, 2).join(' ');
    document.title = (view === 'monitor' ? ticker + ' · ' : '') + name + ' | Yingge Hu';
  }, [language, ticker, view, title, zh]);
  useEffect(() => {
    const tab = document.querySelector('.report-nav [aria-current]');
    if (tab) {
      const nav = tab.parentElement;
      nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
    }
    setShowNotes(false);
  }, [view, zh]);
  const date = new Date(dates[view]).toLocaleDateString(zh ? 'zh-CN' : 'en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  });

  return <>
    <header className="report-header">
      <div className="report-wrap top-row">
        <a className="brand" href="/" aria-label="Yingge Hu"><img src="/orbit.svg" alt="" width="41" height="41" />yh<span>.</span></a>
        <span className="brand-label">{zh ? '量化研究' : 'Quant research'}</span>
        <nav aria-label={zh ? '报告工具' : 'Report controls'}>
          <button className="report-locale" lang={zh ? 'en' : 'zh'} onClick={() => setLanguage(zh ? 'en' : 'zh')}>
            <Globe2 size={15} />{zh ? 'English' : '中文'}
          </button>
          <a className="back" href="/#quant-project"><ArrowUpLeft size={15}/>{zh ? '个人主页' : 'Portfolio'}</a>
        </nav>
      </div>
    </header>
    <main className="report-wrap">
      <div className="mast">
        <h1>{zh ? title[2] : <>{title[0]} <em>{title[1]}</em></>}<span>.</span></h1>
        <button className="report-date" onClick={() => setShowNotes(!showNotes)} aria-expanded={showNotes} aria-controls="report-notes">
          <CalendarDays size={15}/>{date}<Info size={14}/>
        </button>
      </div>
      <div id="report-notes" className="date-note" hidden={!showNotes}>
        {zh ? '本地报告生成日期 ' : 'Local snapshot generated '}{report.generated}.{' '}
        {report.partial && (zh ? '部分日更未完成。各视图标注各自的有效日期。' : 'The daily run was incomplete. Each view shows its own data cutoff. ')}
        {zh ? '个股监测已完成，P8 模拟交易已暂停。' : 'Stock monitoring completed. P8 paper execution is paused.'}
      </div>
      <nav className="report-nav" aria-label={zh ? '报告目录' : 'Reports'}>
        {sections.map(([id,en,cn]) => <a key={id} aria-current={id === view ? 'page' : undefined}
          href={'#' + (id === 'monitor' ? ticker : id)}>{zh ? cn : en}</a>)}
      </nav>
      {view === 'monitor'
        ? <Monitor zh={zh} ticker={ticker} />
        : <Research key={view} zh={zh} view={view} />}
    </main>
    <footer className="report-wrap report-footer">
      <span>Yingge Hu &nbsp; / &nbsp; {zh ? '量化研究' : 'Quant research'}</span>
      <span>{report.partial && (zh ? '部分日更未完成，各模块日期不同。' : 'Partial update. Dates vary by view. ')}
        {zh ? '仅供研究，行情为收盘快照。' : 'Closing snapshots for research only.'}</span>
    </footer>
  </>;
}

createRoot(document.getElementById('report')).render(<Report />);
