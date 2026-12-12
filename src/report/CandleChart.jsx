import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './CandleChart.css';

const up = '#72d8bd';
const down = '#f18482';
const gold = '#efbf82';
const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const smallPrice = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const quantity = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
const quote = n => Number.isFinite(n) ? (n < 1 ? smallPrice : money).format(n) : '—';
const volume = n => Number.isFinite(n) ? quantity.format(n) : '—';
const tint = bar => bar[4] >= bar[1] ? up : down;

function averages(bars, previousBars) {
  const closes = previousBars.slice(-19).map(bar => bar[4]);
  return bars.map(bar => {
    closes.push(bar[4]);
    if (closes.length > 20) closes.shift();
    if (closes.length !== 20 || !closes.every(Number.isFinite)) return null;
    return closes.reduce((a, b) => a + b, 0) / 20;
  });
}

function layout(bars, previousBars, width, height, candle, ma, zh) {
  if (!bars.length) return null;
  const means = ma ? averages(bars, previousBars) : [];
  const values = [...bars.flatMap(b => candle ? [b[2], b[3]] : [b[4]]), ...means].filter(Number.isFinite);
  if (!values.length) return null;
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = high - low || Math.max(.1, high * .02);
  const min = low - span * .065;
  const max = high + span * .065;
  const maxVolume = Math.max(0, ...bars.map(b => b[5] ?? 0));
  const left = 4;
  const right = width - Math.max(58, quote(high).length * 7 + 14);
  const bottom = height - 30;
  const volumeHeight = maxVolume ? bottom * .18 : 0;
  const base = bottom - volumeHeight - 9;
  const gap = (right - left) / bars.length;
  const x = i => left + (i + .5) * gap;
  const y = v => 11 + (max - v) / (max - min) * (base - 11);

  const rough = span / (height < 260 ? 3 : 5);
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(.01, unit * [1, 2, 2.5, 5, 10].find(n => n * unit >= rough));
  const ticks = [];
  for (let n = Math.ceil(min / step); n <= Math.floor(max / step); n++) {
    ticks.push({ y: y(n * step), text: quote(n * step) });
  }
  const format = new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', {
    ...(bars.length > 160 ? { year: '2-digit', month: 'short' } : { month: 'short', day: 'numeric' }),
    timeZone: 'UTC',
  });
  const count = Math.min(bars.length, clamp(Math.floor((right - left) / 90) + 1, 2, 9));
  const dates = Array.from({ length: count }, (_, i) => {
    const idx = Math.round(i * (bars.length - 1) / Math.max(1, count - 1));
    return { x: x(idx), text: format.format(new Date(bars[idx][0])) };
  });

  // Batch each side of the market into three paths. Pointer updates only move
  // the crosshair and labels, even for multi-year daily histories.
  const paths = [up, down].map(color => ({ color, wick: '', body: '', volume: '' }));
  const thickness = Math.max(.65, Math.min(22, gap * .7));
  let line = '', average = '';
  bars.forEach(([, o, h, l, c, v], i) => {
    const px = x(i).toFixed(2);
    const side = paths[c >= o ? 0 : 1];
    if (maxVolume && v > 0) side.volume += 'M' + px + ',' + bottom + 'v-' + (v / maxVolume * volumeHeight).toFixed(2);
    if (candle && [o, h, l, c].every(Number.isFinite)) {
      side.wick += 'M' + px + ',' + y(h).toFixed(2) + 'V' + y(l).toFixed(2);
      side.body += 'M' + px + ',' + y(Math.max(o, c)).toFixed(2) + 'v' + Math.max(1, Math.abs(y(o) - y(c))).toFixed(2);
    }
    if (!candle && Number.isFinite(c)) {
      line += (Number.isFinite(bars[i - 1]?.[4]) ? 'L' : 'M') + px + ',' + y(c).toFixed(2);
    }
    if (Number.isFinite(means[i])) {
      average += (Number.isFinite(means[i - 1]) ? 'L' : 'M') + px + ',' + y(means[i]).toFixed(2);
    }
  });
  return { right, left, bottom, base, gap, x, y, paths, thickness, dates, ticks, average, means, line, maxVolume };
}

const empty = [];
export default function CandleChart({ bars, zh, label, mode, ma, previousBars = empty }) {
  const ref = useRef(null);
  const id = useId();
  const [[width, height], setSize] = useState([750, 330]);
  const [hover, setHover] = useState(null);
  const plot = useMemo(() => layout(bars, previousBars, width, height, mode !== 'line', ma, zh),
    [bars, previousBars, width, height, mode, ma, zh]);
  const available = Boolean(plot);
  useLayoutEffect(() => {
    if (!available) return;
    const observer = new ResizeObserver(([{ contentRect: r }]) => {
      if (r.width && r.height) setSize([r.width, r.height]);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [available]);

  if (!plot) return <div className="candle-empty">{zh ? '暂无行情数据' : 'No prices available'}</div>;
  const last = bars.length - 1;
  const index = Math.min(hover ?? last, last);
  const [date, o, h, l, c, v] = bars[index];
  const { x, y, left, right, bottom, base } = plot;
  const cx = x(index);
  const dateX = clamp(cx, 45, width - 45);
  const cy = Number.isFinite(c) ? y(c) : null;
  const latest = bars[last][4];
  const lastY = Number.isFinite(latest) ? y(latest) : null;
  const color = tint(bars[index]);
  const active = hover !== null;
  const locate = event => {
    const offset = event.clientX - ref.current.getBoundingClientRect().left;
    setHover(clamp(Math.floor((offset - left) / plot.gap), 0, last));
  };
  const navigate = event => {
    const keys = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last };
    if (event.key === 'Escape') return setHover(null);
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    setHover(clamp(keys[event.key], 0, last));
  };
  const keys = zh ? ['开', '高', '低', '收', '量'] : ['O', 'H', 'L', 'C', 'Vol'];
  const fields = [quote(o), quote(h), quote(l), quote(c), volume(v)];
  const flag = (value, fill) => <g transform={`translate(${right},${y(value)})`}>
    <rect x="1" y="-10" width={width - right - 1} height="20" rx="3" fill={fill} />
    <text className="candle-flag" x={width - right - 6} y="4" textAnchor="end">{quote(value)}</text>
  </g>;

  return <div className="candle-chart">
    <div className="candle-legend" style={{ color }}>
      <time dateTime={date}>{date}</time>
      {fields.map((value, i) => <span key={i}><small>{keys[i]}</small>{value}</span>)}
      {ma && <span className="candle-mean"><small>MA20</small>{quote(plot.means[index])}</span>}
    </div>
    <div ref={ref} className="candle-plot">
      <svg viewBox={`0 0 ${width} ${height}`} role="slider" tabIndex={0} aria-label={label}
        aria-valuemin={0} aria-valuemax={last} aria-valuenow={index}
        aria-valuetext={[date, ...fields.map((f, i) => keys[i] + ' ' + f)].join(', ')}
        onPointerMove={locate} onPointerDown={locate}
        onPointerLeave={event => { if (event.pointerType !== 'touch') setHover(null); }}
        onPointerCancel={() => setHover(null)}
        onFocus={() => setHover(i => i ?? last)} onBlur={() => setHover(null)} onKeyDown={navigate}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={up} stopOpacity=".17" />
            <stop offset="1" stopColor={up} stopOpacity=".005" />
          </linearGradient>
        </defs>
        {plot.ticks.map(t => <g key={t.text}>
          <path d={`M${left},${t.y}H${right}`} stroke="#ffffff1a" strokeDasharray="3 4" />
          {(lastY === null || Math.abs(t.y - lastY) > 18) && (!active || cy === null || Math.abs(t.y - cy) > 18) &&
            <text x={width - 6} y={t.y + 4} textAnchor="end">{t.text}</text>}
        </g>)}
        {plot.dates.map((d, i) => <g key={i}>
          <path d={`M${d.x},8V${bottom}`} stroke="#ffffff10" />
          {(!active || Math.abs(d.x + (i === 0 ? 21 : 0) - dateX) > 72) &&
            <text x={d.x} y={height - 8} textAnchor={i === 0 ? 'start' : 'middle'}>{d.text}</text>}
        </g>)}
        <path d={`M${left},${bottom}H${right}V8`} fill="none" stroke="#ffffff24" />
        {plot.maxVolume > 0 && <g>
          <path d={`M${left},${base + 4}H${right}`} stroke="#ffffff17" />
          <text x={width - 6} y={base + 17} textAnchor="end">{volume(plot.maxVolume)}</text>
        </g>}
        {plot.paths.map(p => <g key={p.color} stroke={p.color} fill="none">
          <path d={p.volume} strokeWidth={plot.thickness} opacity=".44" />
          <path d={p.wick} strokeWidth={Math.min(1.1, plot.thickness)} />
          <path d={p.body} strokeWidth={plot.thickness} />
        </g>)}
        {plot.line && <g>
          {!plot.line.slice(1).includes('M') && <path d={`${plot.line}V${base}H${x(0)}Z`} fill={`url(#${id})`} />}
          <path d={plot.line} stroke={up} strokeWidth="1.75" strokeLinejoin="round" fill="none" />
        </g>}
        {plot.average && <path d={plot.average} fill="none" stroke={gold} strokeWidth="1.45" strokeLinejoin="round" />}
        {lastY !== null && <g>
          <path d={`M${left},${lastY}H${right}`} stroke={tint(bars[last])} opacity=".52" strokeDasharray="3 4" />
          {(!active || cy === null || Math.abs(lastY - cy) > 21) && flag(latest, tint(bars[last]))}
        </g>}
        {active && <g>
          <path d={`M${cx},8V${bottom}`} stroke="#e4e7f0" opacity=".64" strokeDasharray="4 3" />
          {cy !== null && <g>
            <path d={`M${left},${cy}H${right}`} stroke="#e4e7f0" opacity=".64" strokeDasharray="4 3" />
            <circle cx={cx} cy={cy} r="4" fill={color} stroke="#101216" strokeWidth="1.5" />
            {flag(c, '#e4e7f0')}
          </g>}
          <g transform={`translate(${dateX},${height - 12})`}>
            <rect x="-45" y="-11" width="90" height="22" rx="3" fill="#e4e7f0" />
            <text className="candle-flag" y="4" textAnchor="middle">{date}</text>
          </g>
        </g>}
      </svg>
    </div>
  </div>;
}
