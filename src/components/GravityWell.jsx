// A surface of revolution viewed at a shallow angle. The meridians and
// elliptical parallels follow the same quadratic profile, so the mesh can
// travel as one composited layer without re-rendering the paths on scroll.
const parallel = (t) => {
  const r = 45 + 485*t*t;
  return [r, .25*r, 166 + 278*(1-t)**2];
};
const lines = Array.from({length: 52}, (_, i) => {
  const a = i * Math.PI / 26;
  const project = ([radius, height, y]) =>
    [(radius*Math.cos(a)).toFixed(1), (y + height*Math.sin(a)).toFixed(1)].join(' ');
  return 'M' + project(parallel(0)) + ' Q' + project([45,11.25,166]) + ' ' + project(parallel(1));
});

export default function GravityWell() {
  return <svg className="gravity-well" viewBox="-560 0 1120 540" fill="none">
    <defs>
      <linearGradient id="well-ink" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#75bde5" stopOpacity="0" />
        <stop offset=".37" stopColor="#89c9f3" stopOpacity=".64"/>
        <stop offset=".65" stopColor="#9ec9ea"/>
        <stop offset=".86" stopColor="#ecbd89"/>
        <stop offset="1" stopColor="#ffdc99"/>
      </linearGradient>
      <radialGradient id="well-flare">
        <stop stopColor="#fff9e8"/>
        <stop offset=".12" stopColor="#ffd59b" stopOpacity=".86"/>
        <stop offset=".55" stopColor="#ffb05d" stopOpacity=".24"/>
        <stop offset="1" stopColor="#f7924b" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="well-haze">
        <stop stopColor="#2876a8" stopOpacity=".33"/>
        <stop offset="1" stopColor="#2978ac" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cy="248" rx="515" ry="245" fill="url(#well-haze)"/>
    <g transform="rotate(-11 0 290)">
      <g stroke="url(#well-ink)" strokeWidth=".95">
        <path d={lines.join(' ')} opacity=".59"/>
        {Array.from({length: 33},(_,i) => {
          const [rx,ry,cy] = parallel(i/32);
          return <ellipse key={i} rx={rx} ry={ry} cy={cy} stroke={i < 6 ? '#efc187' : '#91c8ec'}
            opacity={i < 6 ? .76-i*.065 : .52*(1-(i-6)/26)} />;
        })}
      </g>
      <ellipse cy="166" rx="402" ry="101" stroke="#a8d5f4" strokeDasharray="2 9" opacity=".66" />
      <ellipse cy="165" rx="450" ry="112" stroke="#c2defe" strokeDasharray="148 452 107 681" opacity=".68" />
      <path d="M0 43V505" stroke="#f0ddbc" opacity=".45" strokeDasharray="4 8"/>
      <ellipse cy="444" rx="203" ry="52" fill="url(#well-flare)" opacity=".5"/>
      <ellipse cy="444" rx="45" ry="11.25" fill="#05090e" stroke="#ffe3b5" strokeWidth="2"/>
      <ellipse cx="-34" cy="451" rx="115" ry="4.5" fill="url(#well-flare)"/>
      <g stroke="#b1daf6">
        <circle cx="-402" cy="166" r="8" /><circle cx="-402" cy="166" r="2" fill="#d4edff"/>
        <circle cx="34" cy="267" r="4" fill="#d4edff"/>
        <path d="M278 83h16m-8 -8v16 M-260 244h16m-8 -8v16 M-9 481h18"/>
      </g>
    </g>
  </svg>;
}
