import React from 'react';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';

// Side-view stick figures that loop between two poses (SVG <animate>), used as
// exercise illustrations. Joints are [x, y] in a 200 x 240 box.
const POSES = {
  squat: {
    a: { head: [100, 40], sh: [100, 70], el: [124, 82], wr: [150, 82], hip: [100, 130], kn: [100, 180], an: [100, 226], toe: [122, 228] },
    b: { head: [118, 92], sh: [110, 120], el: [138, 122], wr: [165, 120], hip: [68, 168], kn: [120, 175], an: [104, 226], toe: [126, 228] },
    bones: [['sh', 'el'], ['el', 'wr'], ['sh', 'hip'], ['hip', 'kn'], ['kn', 'an'], ['an', 'toe']],
  },
  pushup: {
    a: { head: [170, 136], sh: [150, 150], el: [150, 175], wr: [150, 202], hip: [95, 168], kn: [62, 182], an: [30, 196], toe: [26, 204] },
    b: { head: [172, 174], sh: [150, 186], el: [126, 192], wr: [150, 202], hip: [95, 192], kn: [62, 196], an: [30, 199], toe: [26, 205] },
    bones: [['sh', 'el'], ['el', 'wr'], ['sh', 'hip'], ['hip', 'kn'], ['kn', 'an'], ['an', 'toe']],
  },
  lunges: {
    a: { head: [100, 42], sh: [100, 70], el: [103, 98], wr: [106, 124], hip: [100, 130], kn: [122, 178], an: [132, 226], toe: [152, 228], kn2: [78, 178], an2: [58, 222], toe2: [48, 228] },
    b: { head: [98, 82], sh: [98, 110], el: [101, 138], wr: [104, 164], hip: [96, 168], kn: [140, 176], an: [134, 226], toe: [154, 228], kn2: [76, 212], an2: [40, 222], toe2: [30, 228] },
    bones: [['sh', 'el'], ['el', 'wr'], ['sh', 'hip'], ['hip', 'kn'], ['kn', 'an'], ['an', 'toe'], ['hip', 'kn2'], ['kn2', 'an2'], ['an2', 'toe2']],
  },
  plank: {
    a: { head: [174, 158], sh: [152, 172], el: [152, 200], wr: [182, 200], hip: [96, 182], kn: [62, 190], an: [30, 198], toe: [26, 205] },
    b: { head: [174, 157], sh: [152, 171], el: [152, 200], wr: [182, 200], hip: [96, 179], kn: [62, 189], an: [30, 198], toe: [26, 205] },
    bones: [['sh', 'el'], ['el', 'wr'], ['sh', 'hip'], ['hip', 'kn'], ['kn', 'an'], ['an', 'toe']],
  },
};

const SPLINE = { calcMode: 'spline', keyTimes: '0;0.5;1', keySplines: '0.45 0 0.55 1;0.45 0 0.55 1' };

function Anim({ attr, a, b, dur, still }) {
  if (still) return null;
  return <animate attributeName={attr} values={`${a};${b};${a}`} dur={dur} repeatCount="indefinite" {...SPLINE} />;
}

export default function PoseFigure({ exercise = 'squat', className = 'h-40 w-40', duration = 2.4, showFloor = true, joints = true, still = false, jointClass = 'fill-accent' }) {
  const reduced = usePrefersReducedMotion() || still;
  const pose = POSES[exercise] || POSES.squat;
  const { a, b } = pose;
  const dur = `${duration}s`;

  return (
    <svg viewBox="0 0 200 240" className={className} role="img" aria-label={`${exercise} illustration`}>
      {showFloor && <line x1="10" y1="231" x2="190" y2="231" className="stroke-line" strokeWidth="3" strokeLinecap="round" />}
      <g className="stroke-ink" strokeWidth="9" strokeLinecap="round" fill="none">
        {pose.bones.map(([p, q]) => (
          <line key={`${p}-${q}`} x1={a[p][0]} y1={a[p][1]} x2={a[q][0]} y2={a[q][1]}>
            <Anim attr="x1" a={a[p][0]} b={b[p][0]} dur={dur} still={reduced} />
            <Anim attr="y1" a={a[p][1]} b={b[p][1]} dur={dur} still={reduced} />
            <Anim attr="x2" a={a[q][0]} b={b[q][0]} dur={dur} still={reduced} />
            <Anim attr="y2" a={a[q][1]} b={b[q][1]} dur={dur} still={reduced} />
          </line>
        ))}
      </g>
      <circle cx={a.head[0]} cy={a.head[1]} r="15" className="fill-ink">
        <Anim attr="cx" a={a.head[0]} b={b.head[0]} dur={dur} still={reduced} />
        <Anim attr="cy" a={a.head[1]} b={b.head[1]} dur={dur} still={reduced} />
      </circle>
      {joints &&
        ['el', 'hip', 'kn', 'kn2'].filter((j) => a[j]).map((j) => (
          <circle key={j} cx={a[j][0]} cy={a[j][1]} r="6.5" className={`${jointClass} stroke-ink`} strokeWidth="3">
            <Anim attr="cx" a={a[j][0]} b={b[j][0]} dur={dur} still={reduced} />
            <Anim attr="cy" a={a[j][1]} b={b[j][1]} dur={dur} still={reduced} />
          </circle>
        ))}
    </svg>
  );
}
