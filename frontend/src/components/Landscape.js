import React, { memo } from "react";

// One silhouette per ridge keeps the tree detail out of the DOM.
function ridge(layer) {
  let seed = 127 + layer;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const height = x => {
    const edge = Math.abs(x - 720) / 720;
    return 430 + layer * 46 - (285 - layer * 21) * edge ** 1.7
      + 31 * Math.sin(x / 82 + layer * 2) + 9 * Math.cos(x / 30 + layer)
      + 4 * Math.sin(x / 13);
  };
  let d = "M0 700";
  for (let x = 0; x <= 1440; x += 4) {
    d += `L${x} ${Math.round(height(x) + random() * 5)}`;
  }
  d += "V700Z";
  if (layer < 2) return d;
  for (let x = 0; x < 1440; x += 4 + Math.floor(random() * layer)) {
    const y = Math.round(height(x)) + 10;
    const h = Math.round((12 + random() ** 3 * layer * layer * 5) * (.35 + Math.abs(x - 720) / 900));
    d += `M${x} ${y-h}`;
    for (const side of [1,-1]) {
      for (let j = 2; j <= 7; j++) {
        const k = side === 1 ? j : 9 - j;
        const w = Math.round(h * k / 47);
        const b = y - h + Math.round(h * k / 7);
        d += `L${x + side * w} ${b}L${x + side * Math.round(w * .55)} ${b - Math.round(h / 14)}`;
      }
      if (side === 1) d += `L${x} ${y + 8}`;
    }
    d += "Z";
  }
  return d;
}

const ridges = Array.from({length: 6}, (_, i) => ridge(i));

export default memo(function Landscape() {
  return <div className="scene" aria-hidden="true">
    <div className="sun" />
    <svg className="birds" viewBox="0 0 160 80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M10 38q9-2 15 5 3-9 14-10" />
      <path d="M56 16q7-1 12 4 4-6 11-6" />
      <path d="M84 55q12-2 19 6 4-11 17-12" />
      <path d="M130 26q5 0 9 4 3-5 9-5" />
    </svg>
    <svg className="hills" viewBox="0 0 1440 700" preserveAspectRatio="none">
      {ridges.map((d, i) => <path key={i} fill={`var(--hill${i})`} d={d} />)}
    </svg>
  </div>;
});