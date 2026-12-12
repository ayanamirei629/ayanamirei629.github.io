import { useState } from 'react';
import report from '../data/quantReport.json';
import marks from '../data/paperSnapshot.json';
import SeriesChart from './SeriesChart';

const { market, daily, strategy, signals, macro, audit, session } = report;
const signed = n => (n > 0 ? '+' : '') + n.toFixed(2) + '%';
const fixed = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function Stats({ rows }) {
  return <dl className="metrics">{rows.map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
function Picker({ labels, current, change }) {
  return <div className="periods">{labels.map((label,i) =>
    <button key={label} onClick={() => change(i)} aria-pressed={i === current}>{label}</button>)}</div>;
}
function Series({ zh, paper }) {
  const [window, setWindow] = useState(1);
  const data = paper ? marks : market.slice(-[21,63,126,252][window]);
  const last = data.at(-1)[1];
  const title = paper ? (zh ? 'P8 暂停期估值变动' : 'P8 · Fixed holdings during the pause') : (zh ? '标普 500 收盘点位' : 'S&P 500 · Daily close');
  return <section className="panel reading">
    <div className="data-heading"><h2>{title}</h2>
      {!paper && <Picker labels={['1M','3M','6M','1Y']} current={window} change={setWindow} />}</div>
    <div className="read-value">{paper ? signed(last) : fixed(last)} <small>{paper
      ? (zh ? '相对初始总名义敞口' : 'of initial gross notional')
      : signed((last / data[0][1] - 1) * 100)}</small>
    </div>
    <SeriesChart points={data} percent={paper} zh={zh} label={title}/>
    <p>{data[0][0]} – {data.at(-1)[0]} &nbsp; · &nbsp; {paper
      ? (zh ? '模拟交易已暂停。仅按固定股票和 ETF 的收盘价估值，未计入交易、现金变动、期权或费用。该比例不代表账户收益。'
        : 'Paper trading is paused. This measures the price change of fixed stock and ETF positions relative to initial gross notional. It excludes trades, cash movements, options and fees. Account returns are measured separately.')
      : (zh ? '区间涨跌以所选范围首尾收盘点位计算。' : 'Change is measured between the first and last closes in the selected period.')}</p>
  </section>;
}

function Comparison({ zh }) {
  const [phase, setPhase] = useState(2);
  const rows = [...strategy.rows, strategy.benchmark];
  return <section className="panel reading">
    <div className="data-heading"><h2>{zh ? '历史研究与同期 SPY' : 'Historical candidates vs. SPY'}</h2>
      <Picker labels={zh ? ['验证期','确认期','历史留出期'] : ['Validation','Confirmation','Holdout']} current={phase} change={setPhase} />
    </div>
    <p>{zh ? '按历史留出期夏普比率排序。编号在三个区间内保持一致。' : 'Ranked by holdout Sharpe ratio. Each candidate keeps the same ID across all three periods.'}</p>
    <table><thead><tr>{(zh ? ['候选','年化收益','夏普比率','最大回撤'] : ['Candidate','CAGR','Sharpe','Max drawdown']).map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => {
        const [cagr, sharpe, dd] = row[phase];
        return <tr key={i}><th scope="row">{i === strategy.rows.length ? 'SPY' : String(i+1).padStart(2,'0')}</th>
          <td>{cagr.toFixed(1)}%</td><td><span>{sharpe.toFixed(2)}</span><i style={{width: Math.max(0, Math.min(100, sharpe * 25)) + '%'}}/></td><td>{dd.toFixed(1)}%</td></tr>;
      })}</tbody></table>
    <p>{zh ? '结果来自历史回测，包含尚未获准用于交易的研究方案。P8 模拟记录单独展示。' :
      'Historical backtests include experimental strategies. SPY uses the same dates. P8 paper observations are reported separately.'}</p>
  </section>;
}

export default function Research({ view, zh }) {
  if (view === 'market' || view === 'paper') return <Series zh={zh} paper={view === 'paper'} />;
  if (view === 'strategy') return <Comparison zh={zh}/>;
  if (view === 'macro') {
    const names = zh ? ['牛市趋势','区间震荡','熊市去杠杆','恐慌反弹'] : ['Bull trend','Range','Bear deleveraging','Panic rebound'];
    return <section className="panel reading">
      <h2>{zh ? '市场状态概率' : 'Market state probabilities'}</h2>
      <p>{zh ? '模型对当日市场状态的概率估计，仅用于历史研究。' : 'Estimated probabilities describe the observed session. They do not forecast the next move.'}</p>
      <div className="state-bars">{macro.states.map((v,i) => <div key={i}><span>{names[i]}</span>
        <div><i style={{width: v+'%'}}/></div><b>{v.toFixed(1)}%</b></div>)}</div>
      <p>CNN Fear &amp; Greed &nbsp; · &nbsp; {macro.fearGreed} / 100 &nbsp; · &nbsp; {macro.date}</p>
    </section>;
  }
  if (view === 'daily') return <div className="two-up">
    <section className="panel reading"><h2>{zh ? '当日监测信号' : 'Monitor signals'}</h2>
      <p>{session} · {report.current} {zh ? '个当日标的' : 'current symbols'}</p>
      <Stats rows={[[zh ? '新触发' : 'New signals', signals.new],[zh ? '待确认' : 'Awaiting confirmation',signals.pending],
        [zh ? '顶部信号' : 'Top signals',signals.top],[zh ? '底部信号' : 'Bottom signals',signals.bottom]]}/>
      <p>{zh ? '同一组信号分别按状态与方向统计。' : 'Both rows describe the same signals, grouped first by status and then by direction.'}</p>
    </section>
    <section className="panel reading"><h2>{zh ? '五日模型' : 'Five-day model'}</h2>
      <p>{daily.date} · {zh ? '样本外验证' : 'Out-of-sample validation'}</p>
      <Stats rows={[[zh ? '方向准确率' : 'Directional accuracy', daily.accuracy.toFixed(1)+'%'],[zh ? '相关系数' : 'Correlation',daily.correlation.toFixed(3)],
        [zh ? '完整覆盖' : 'Full coverage',daily.full],[zh ? '历史数据有限' : 'Limited history',daily.limited]]}/>
      <p>{daily.eligible ? (zh ? '通过生产资格检查。' : 'Eligible for production review.') : (zh ? '未通过生产资格检查。' : 'The model remains ineligible for production.')}</p>
    </section>
  </div>;
  return <section className="panel reading"><h2>{zh ? 'AI-P0 V4 前瞻验证记录' : 'AI-P0 V4 · Forward validation'}</h2>
    <p>{zh ? '已登记的信号须经过完整观察窗口，才能计入独立验证。' : 'Registered signals count toward independent validation only after the full observation window has elapsed.'}</p>
    <Stats rows={[[zh ? '已登记' : 'Registered signals', audit.registered],[zh ? '待观察' : 'Pending', audit.pending],
      [zh ? '独立观察已完成' : 'Completed observations', audit.matured],[zh ? '所需样本' : 'Required observations', audit.required]]}/>
    <p>{zh ? '前瞻验证独立于历史回测与模拟盘估值。' : 'Forward validation is tracked separately from historical simulations and paper valuations.'}</p>
  </section>;
}
