// Vector studies of a distributed network and a stack of scan planes.
// The geometry illustrates the research topics without representing measurements.
function Network() {
  const nodes = [[99,113],[167,59],[195,167],[272,102],[353,51],[375,155],[467,97]];
  return <g>
    <g stroke="#95c4e8" strokeWidth=".85" strokeOpacity=".52" strokeDasharray="2 5">
      {nodes.flatMap(([x,y],i) => nodes.slice(i+1).map(([u,v]) => (
        <path key={x+'-'+u} d={`M${x} ${y} L${u} ${v}`} />
      )))}
    </g>
    {nodes.map(([x,y],i) => <g key={x} transform={'translate('+x+' '+y+')'}>
      <circle r={i===3?55:31} fill="url(#node-glow)"/>
      {Array.from({length: i===3?5:3},(_,j) =>
        <path key={j} d="M-24 0 0 -13 24 0 0 13Z" stroke="#97cde7" fill="#163448" fillOpacity=".64" strokeWidth=".9"
          transform={'translate(0 '+(8-6*j)+') scale('+(i===3?1.36:.78)+')'}/>)}
      <circle cy={i===3?-16:-4} r="3.4" fill="#f3faff"/>
    </g>)}
    <path className="trace" d="M99 109 167 55 272 86 375 151 467 93" stroke="#bff6ff" strokeWidth="1.6" strokeDasharray="13 395" />
  </g>;
}
function Scans() {
  return <g transform="translate(280 112) rotate(-16) skewY(8)">
    {Array.from({length: 15},(_,i) => (
      <g key={i} transform={`translate(${i*14-100} ${(i-7)*2}) skewY(-18)`}>
        <rect x="-61" y="-76" width="122" height="152" rx="6" fill="#191524" fillOpacity=".35" stroke="#b6a6eb" strokeOpacity=".27" />
        {Array.from({length: 8},(_,j) => <ellipse key={j} rx={12+j*5} ry={22+j*6} fill="none"
          transform={`rotate(${11*Math.sin(i*.19+j*.22)})`} stroke="#d4c4f4" strokeWidth=".95" strokeOpacity={.32+i*.026} />)}
      </g>
    ))}
    <path className="trace" d="M-215 0 H225" stroke="#f3cd98" strokeWidth="1.8" strokeDasharray="46 390"/>
  </g>;
}

export default function ProjectFigure({ imaging, label }) {
  return <svg viewBox="0 0 560 220" className="project-figure" role="img" aria-label={label} fill="none">
    {!imaging && <defs><radialGradient id="node-glow"><stop stopColor="#b5edff" stopOpacity=".48"/><stop offset="1" stopColor="#63daff" stopOpacity="0"/></radialGradient></defs>}
    <g stroke="currentColor" strokeWidth=".7" opacity=".35">
      <ellipse cx="280" cy="110" rx="245" ry="74" strokeDasharray="1 5" transform="rotate(-9 280 110)" />
      <path d="M20 110h520M280 6v208" strokeDasharray="1 7"/>
      <path d="M14 103v14m-7-7h14m518 0h14m-7-7v14M272 10h16M272 210h16" />
    </g>
    {imaging ? <Scans/> : <Network/>}
  </svg>;
}
