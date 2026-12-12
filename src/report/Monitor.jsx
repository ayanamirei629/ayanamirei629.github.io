import { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickChart, ChartLine, ChevronLeft, ChevronRight, ChevronsUpDown, Search, X } from 'lucide-react';
import { items } from '../data/monitorPrices.json';
import report from '../data/quantReport.json';
import CandleChart from './CandleChart';

const sectors = [...new Set(items.map(item => item.sector))].sort();
const periods = { '1M': 21, '3M': 63, '6M': 126, '1Y': 252, '2Y': 504, '3Y': 756 };
const money = value => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const signed = value => (value > 0 ? '+' : '') + value.toFixed(2);
const change = item => (item.close / item.previous - 1) * 100;
const tone = value => value === 0 ? '' : value > 0 ? 'gain' : 'loss';

function PricePanel({ item, zh, onStep, canStep, toggleList, expanded }) {
  const [range, setRange] = useState('3M');
  const [mode, setMode] = useState('candle');
  const [ma, setMA] = useState(true);
  const [result, setResult] = useState(null);
  const [attempt, retry] = useState(0);
  const { ticker, close, previous, date } = item;
  const history = result?.ticker === ticker ? result.history : null;
  const failed = result?.ticker === ticker && result.error;
  const bars = useMemo(() => history?.slice(-periods[range]), [history, range]);
  const previousBars = useMemo(() => history?.slice(-periods[range] - 19, -periods[range]), [history, range]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch('/quotes/' + ticker + '.json?v=' + report.generated, { signal: controller.signal });
      if (!response.ok) throw Error('Quote unavailable');
      const rows = await response.json();
      if (rows.at(-1)?.[0] !== date || rows.at(-1)?.[4] !== close) throw Error('Quote date mismatch');
      if (!controller.signal.aborted) setResult({ ticker, history: rows });
    }
    load().catch(() => {
      if (!controller.signal.aborted) setResult({ ticker, error: true });
    });
    return () => controller.abort();
  }, [ticker, close, date, attempt]);
  const delta = close - previous;
  const volume = bars?.at(-1)[5];
  const figures = bars && [
    [zh ? '区间最高' : 'Period high', money(Math.max(...bars.map(row => row[2])))],
    [zh ? '区间最低' : 'Period low', money(Math.min(...bars.map(row => row[3])))],
    [zh ? '当日成交量' : 'Daily volume', volume == null ? '—' : Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(volume)],
    [zh ? '交易日数' : 'Sessions', bars.length],
  ];

  return <section className="panel instrument">
    <div className="quote-head">
      <div className="symbol">
        <div className="symbol-title">
          <h2>{ticker}</h2><button className="open-picker" aria-expanded={expanded} onClick={toggleList} aria-label={zh ? '查找标的' : 'Find symbol'}><ChevronsUpDown size={17}/></button>
          <div className="step">
            {[-1, 1].map(dir => <button key={dir} aria-label={dir < 0 ? (zh ? '上一个标的' : 'Previous symbol') : (zh ? '下一个标的' : 'Next symbol')}
              disabled={!canStep} onClick={() => onStep(dir)}>{dir < 0 ? <ChevronLeft size={16}/> : <ChevronRight size={16}/>}</button>)}
          </div>
        </div>
        <p>{item.name} · {item.sector} · {item.etf ? 'ETF' : (zh ? '股票' : 'Stock')}</p>
      </div>
      <div className="close-price">
        <strong>{money(close)}</strong> <small>USD</small>
        <p className={tone(delta)}>{signed(delta)} &nbsp; {signed(change(item))}%</p>
      </div>
    </div>
    {date !== report.session && <p className="warning">{zh ? '该标的行情已停止更新，最后收盘日为 ' : 'Archived quote. Last close on '}{date}</p>}
    <div className="chart-tools">
      <div className="periods" role="group" aria-label={zh ? '图表区间' : 'Chart range'}>
        {Object.keys(periods).map(key => <button key={key} onClick={() => setRange(key)} aria-pressed={key === range}>{key}</button>)}
      </div>
      <div className="mode" role="group" aria-label={zh ? '图表类型' : 'Chart type'}>
        <button aria-pressed={ma} onClick={() => setMA(!ma)}>MA20</button>
        <button aria-label={zh ? 'K 线图' : 'Candles'} aria-pressed={mode === 'candle'} onClick={() => setMode('candle')}><CandlestickChart size={17}/></button>
        <button aria-label={zh ? '折线图' : 'Line chart'} aria-pressed={mode === 'line'} onClick={() => setMode('line')}><ChartLine size={17}/></button>
      </div>
    </div>
    {bars ? <CandleChart key={ticker + range} bars={bars} previousBars={previousBars} mode={mode} ma={ma} zh={zh}
      label={ticker + (zh ? ' 日线价格和成交量' : ' daily prices and volume')} />
      : <div className="candle-empty" role="status">{failed
        ? <button onClick={() => { setResult(null); retry(n => n + 1); }}>{zh ? '加载失败，点击重试' : 'Unable to load prices. Retry'}</button>
        : zh ? '正在加载行情…' : 'Loading prices…'}</div>}
    {figures && <div className="quote-stats">{figures.map(([label,value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}</div>}
  </section>;
}

export default function Monitor({ zh, ticker }) {
  const [query, setQuery] = useState('');
  const [asset, setAsset] = useState('all');
  const [sector, setSector] = useState('');
  const [sortBy, setSort] = useState('ticker');
  const [expanded, setExpanded] = useState(false);
  const list = useRef(null);
  const input = useRef(null);
  const item = items.find(x => x.ticker === ticker);
  const matches = useMemo(() => {
    const q = query.trim().toUpperCase();
    const result = items.filter(s =>
      (asset === 'all' || s.etf === (asset === 'etf')) && (!sector || s.sector === sector) &&
      (s.ticker.includes(q) || s.name.toUpperCase().includes(q)));
    return result.sort((a,b) => {
      if (q) {
        const rank = s => s.ticker === q ? 0 : s.ticker.startsWith(q) ? 1 : 2;
        if (rank(a) !== rank(b)) return rank(a) - rank(b);
      }
      if (sortBy === 'ticker') return a.ticker.localeCompare(b.ticker);
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return sortBy === 'up' ? change(b) - change(a) : change(a) - change(b);
    });
  }, [asset, sector, query, sortBy]);

  useEffect(() => {
    const selected = list.current.querySelector('[aria-current]');
    if (!selected) { list.current.scrollTop = 0; return; }
    const { offsetTop: y, offsetHeight: h } = selected;
    const panel = list.current;
    if (y < panel.scrollTop || y + h > panel.scrollTop + panel.clientHeight) panel.scrollTop = y - 2 * h;
  }, [ticker, expanded]);
  useEffect(() => {
    // A fresh search or sort should reveal the first match, even when the
    // currently displayed symbol is much further down the new list.
    if (query || sector || asset !== 'all' || sortBy !== 'ticker') list.current.scrollTop = 0;
  }, [asset, query, sector, sortBy]);
  const choose = symbol => {
    setExpanded(false);
    location.hash = symbol;
    if (matchMedia('(max-width: 900px)').matches) {
      input.current.blur();
      requestAnimationFrame(() => document.querySelector('.instrument')?.scrollIntoView({ block: 'nearest' }));
    }
  };
  const step = dir => {
    const pos = matches.indexOf(item);
    const next = pos < 0 ? (dir < 0 ? matches.length - 1 : 0) : (pos + dir + matches.length) % matches.length;
    if (matches[next]) choose(matches[next].ticker);
  };
  const find = () => {
    setExpanded(true);
    requestAnimationFrame(() => input.current?.focus());
  };
  const { up, down, flat } = report.breadth;
  const all = up + down + flat;

  return <>
    <div className="monitor-grid">
      <PricePanel item={item} zh={zh} onStep={step} canStep={matches.length > 1 || (matches.length === 1 && matches[0] !== item)}
        toggleList={() => expanded ? setExpanded(false) : find()} expanded={expanded} />
      <aside className={'panel watch' + (expanded ? ' expanded' : '')} aria-label={zh ? '监测标的列表' : 'Monitored symbols'}>
        <div className="watch-header">
          <h2>{zh ? '监测列表' : 'Watchlist'} <small>{matches.length}</small></h2>
          <button className="close-list" onClick={() => setExpanded(false)} aria-label={zh ? '关闭列表' : 'Close list'}><X size={18}/></button>
          <select aria-label={zh ? '排序' : 'Sort by'} value={sortBy} onChange={e => setSort(e.target.value)}>
            <option value="ticker">{zh ? '按代码' : 'Symbol'}</option><option value="up">{zh ? '涨幅优先' : 'Gainers'}</option><option value="down">{zh ? '跌幅优先' : 'Decliners'}</option>
          </select>
        </div>
        <div className="watch-query"><Search size={16}/><input type="search" ref={input} value={query} placeholder={zh ? '搜索代码或公司' : 'Search symbol or company'}
          aria-label={zh ? '搜索代码或公司' : 'Search symbol or company'} onChange={e => setQuery(e.target.value)} onKeyDown={event => {
            if (event.key === 'Enter' && matches.length) choose(matches[0].ticker);
            if (event.key === 'Escape') { setQuery(''); setExpanded(false); }
          }} /></div>
        <div className="watch-filters">
          <select value={asset} onChange={e => setAsset(e.target.value)} aria-label={zh ? '资产类型' : 'Asset type'}>
            <option value="all">{zh ? '全部类型' : 'All assets'}</option><option value="stock">{zh ? '股票' : 'Stocks'}</option><option value="etf">ETFs</option>
          </select>
          <select value={sector} onChange={e => setSector(e.target.value)} aria-label={zh ? '板块' : 'Sector'}>
            <option value="">{zh ? '全部板块' : 'All sectors'}</option>{sectors.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="list-head"><span>{zh ? '代码' : 'Symbol'}</span><span>{zh ? '收盘' : 'Close'}</span><span>{zh ? '日涨跌' : 'Day %'}</span></div>
        <div className="watch-items" ref={list}>{matches.map(s => <button key={s.ticker} aria-current={s.ticker === ticker ? 'true' : undefined} onClick={() => choose(s.ticker)}>
          <span><b>{s.ticker}</b><small>{s.name}</small></span><span>{money(s.close)}</span>
          {s.date === report.session ? <span className={tone(change(s))}>{signed(change(s))}%</span> : <span>{zh ? '历史' : 'Archive'}</span>}
        </button>)}
        {!matches.length && <button className="no-match" onClick={() => { setAsset('all'); setSector(''); setQuery(''); }}>{zh ? '无匹配标的，清空筛选' : 'No results. Clear filters'}</button>}</div>
      </aside>
    </div>
    <section className="breadth panel">
      <div><h2>{zh ? '市场宽度' : 'Market breadth'}</h2>
        <p>{report.current} / {report.coverage} {zh ? '个标的有当日收盘价' : 'symbols with a current close'}</p>
      </div>
      <div className="bar-group"><div className="distribution">
        <i style={{width: up/all*100+'%'}}/><i style={{width: flat/all*100+'%'}}/><i style={{width: down/all*100+'%'}}/>
      </div><div className="distribution-key">
        <span className="gain">{up} {zh ? '上涨' : 'advancing'}</span><span>{flat} {zh ? '持平' : 'flat'}</span><span className="loss">{down} {zh ? '下跌' : 'declining'}</span>
      </div></div>
    </section>
  </>;
}
