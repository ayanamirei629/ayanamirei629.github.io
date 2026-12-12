import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import './SeriesChart.css';

const price = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clamp = (v, low, high) => Math.max(low, Math.min(v, high));

function geometry(points, width, height, percent, zh) {
  const values = points.map(p => p[1]).filter(Number.isFinite);
  if (!values.length) return null;
  const high = Math.max(...values);
  const low = Math.min(...values);
  const span = high - low || Math.max(Math.abs(high) * .02, .1);
  const rough = span / (height < 250 ? 3 : 4);
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(.01, unit * [1, 2, 2.5, 5, 10].find(n => n * unit >= rough));
  const min = low - Math.max(span * .09, .005);
  const max = high + Math.max(span * .09, .005);
  const left = 8;
  const right = width - Math.max(64, Math.max(...[low, high].map(v => price.format(v).length)) * 7 + 19);
  const bottom = height - 36;
  const x = i => left + i * (right - left) / Math.max(1, points.length - 1);
  const y = v => 12 + (max - v) / (max - min) * (bottom - 12);
  const ticks = [];
  const decimals = percent || step < .1 || step === .25 ? 2 : Number.isInteger(step) ? 0 : 1;
  const scale = new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
  for (let i = Math.ceil(min / step); i <= Math.floor(max / step); i++) {
    ticks.push({ y: y(i * step), text: scale.format(i * step) + (percent ? '%' : '') });
  }

  const date = new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', {
    month: 'short', day: 'numeric', timeZone: 'UTC',
  });
  const count = Math.min(points.length, clamp(Math.floor((right - left) / 88) + 1, 2, 7));
  const dates = Array.from({ length: count }, (_, i) => {
    const index = Math.round(i * (points.length - 1) / (count - 1));
    return { x: x(index), text: date.format(new Date(points[index][0])) };
  });

  // Break both the line and its fill on missing sessions. Keep a lone close visible.
  const segments = [];
  let segment = [];
  points.forEach(([, value], i) => {
    if (!Number.isFinite(value)) {
      segment = [];
      return;
    }
    if (!segment.length) segments.push(segment);
    segment.push([x(i), y(value)]);
  });
  const paths = segments.map(s => ({
    start: s[0], end: s.at(-1), line: 'M' + s.map(pair => pair.join(',')).join('L'),
  }));
  return { left, right, bottom, x, y, ticks, dates, paths };
}

export default function SeriesChart({ points, zh, label, percent = false }) {
  const ref = useRef(null);
  const id = useId();
  const [[width, height], resize] = useState([800, 290]);
  const [hover, setHover] = useState(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) => {
      if (r.width && r.height) resize([r.width, r.height]);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const plot = useMemo(() => geometry(points, width, height, percent, zh), [points, width, height, percent, zh]);
  const last = points.length - 1;
  const index = Math.min(hover ?? last, last);
  const [date, value] = points[index] || [];
  const missing = zh ? '暂无数据' : 'No data';
  const quote = Number.isFinite(value) ? price.format(value) + (percent ? '%' : '') : missing;
  const locate = event => {
    const offset = event.clientX - ref.current.getBoundingClientRect().left;
    setHover(clamp(Math.round((offset - plot.left) / (plot.right - plot.left) * last), 0, last));
  };
  const navigate = event => {
    const keys = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: last };
    if (event.key === 'Escape') return setHover(null);
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    setHover(clamp(keys[event.key], 0, last));
  };
  const cx = plot?.x(index);
  const cy = plot && Number.isFinite(value) ? plot.y(value) : null;
  const active = hover !== null;
  return <div className="series-chart" ref={ref}>
    {!plot ? <span>{missing}</span> : <svg
      role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={last}
      aria-valuenow={index} aria-valuetext={date + ' · ' + quote}
      viewBox={`0 0 ${width} ${height}`}
      onPointerMove={locate} onPointerDown={locate}
      onPointerLeave={e => { if (e.pointerType !== 'touch') setHover(null); }}
      onPointerCancel={() => setHover(null)}
      onFocus={() => setHover(i => i ?? last)} onBlur={() => setHover(null)}
      onKeyDown={navigate}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".005" />
        </linearGradient>
      </defs>
      {plot.ticks.map(t => <g key={t.text}>
        <path d={`M${plot.left},${t.y}H${plot.right}`} stroke="#ffffff24" strokeDasharray="3 5" />
        <text x={width - 6} y={t.y + 4} textAnchor="end">{t.text}</text>
      </g>)}
      {plot.dates.map((d, i) => <g key={i}>
        <path d={`M${d.x},12V${plot.bottom}`} stroke="#ffffff0c" />
        <text x={d.x} y={height - 9} textAnchor={i === 0 ? 'start' : 'middle'}>{d.text}</text>
      </g>)}
      {plot.paths.map(({ start, end, line }, i) => start === end
        ? <circle key={i} cx={start[0]} cy={start[1]} r="2.5" fill="currentColor" />
        : <g key={i}>
          <path d={`${line}V${plot.bottom}H${start[0]}Z`} fill={`url(#${id})`} />
          <path d={line} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        </g>)}
      {active && <g>
        <path d={`M${cx},12V${plot.bottom}`} stroke="currentColor" opacity=".64" strokeDasharray="4 3" />
        <g transform={`translate(${clamp(cx, 46, width - 46)},${height - 13})`}>
          <rect x="-46" y="-12" width="92" height="24" rx="4" fill="currentColor" />
          <text className="series-chart-readout" y="4" textAnchor="middle">{date}</text>
        </g>
      </g>}
      {cy !== null && <g>
        {active && <g>
          <path d={`M${plot.left},${cy}H${plot.right}`} stroke="currentColor" opacity=".64" strokeDasharray="4 3" />
          <rect x={plot.right + 4} y={cy - 12} width={width - plot.right - 4} height="24" rx="4" fill="currentColor" />
          <text className="series-chart-readout" x={width - 6} y={cy + 4} textAnchor="end">{quote}</text>
        </g>}
        <circle cx={cx} cy={cy} r="8" fill="currentColor" opacity=".19" />
        <circle cx={cx} cy={cy} r="4" fill="currentColor" stroke="#0f1216" strokeWidth="1.5" />
      </g>}
    </svg>}
  </div>;
}
