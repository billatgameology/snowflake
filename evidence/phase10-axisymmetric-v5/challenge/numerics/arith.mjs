// Challenge (numerics), scratch arithmetic. Inputs copied from map-probe.md Tables B1-B4,
// probe-audit/regime-audit.log, class-shares.log and stepping-equal-start.log (this folder).
const say = (s) => console.log(s);

// 1. The mark's sensitivity to an error e in the kinetic resistance, sphere split: growth scales
//    as 1/(1 + s_k e) with s_k the kinetic share (0.2994 to 0.3449 on case C's spheres).
const marked = { basal: 1.024189, prism: 1.015429 };
for (const [arm, r] of Object.entries(marked)) {
  for (const sk of [0.30, 0.34]) {
    const eHigh = (r / 1.1 - 1) / sk; // resistance too low by this much reaches 1.10
    const eLow = (r / 0.9 - 1) / sk; // too high by this much reaches 0.90
    say(`mark sensitivity, ${arm} ${r}, kinetic share ${sk}: ratio leaves [0.9, 1.1] only when the kinetic resistance is off by ${(eHigh * 100).toFixed(1)}% or ${(eLow * 100).toFixed(1)}% or more`);
  }
}

// 2. solver-axi's remaining grid error if the last increment ratio q persists (geometric tail),
//    against the last increment that the draft calls the grid error.
const series = {
  "case C v7 basal": [0.912053, 0.969166, 1.003784, 1.024189],
  "case C v7 prism": [0.904206, 0.960894, 0.995218, 1.015429],
  "case C v7 top-terrace": [0.9797844854687403, 1.0457833288313934, 1.1004763379584612, 1.1250730499245312],
};
for (const [name, v] of Object.entries(series)) {
  const i2 = v[2] - v[1];
  const i3 = v[3] - v[2];
  const q = i3 / i2;
  const tail = (i3 * q) / (1 - q);
  say(`${name}: last increment ${(i3 * 100).toFixed(4)} points, ratio ${q.toFixed(4)} (order ${Math.log2(1 / q).toFixed(3)}); tail ${(tail * 100).toFixed(4)} points = ${(tail / i3).toFixed(3)} x the last increment; h -> 0 about ${(v[3] + tail).toFixed(4)}`);
}

// 3. Literal reading against the cfl 0.05 row: draft's fixed-time x_G against an equal-start x_G,
//    using the -6 C analogues over case C's times (stepping-equal-start.log): +2.7508% and +1.7915%.
for (const [label, x] of [["fixed-time (draft)", 0.027508], ["equal start", 0.017915], ["equal start, case A interval", 0.026259]]) {
  say(`literal reading over cfl 0.05 growth, ${label} x_G ${(x * 100).toFixed(4)}%: basal ${(0.912053 / (1 + x)).toFixed(4)}, prism ${(0.904206 / (1 + x)).toFixed(4)}; marked 0.04375 rows ${(1.024189 / (1 + x)).toFixed(4)} / ${(1.015429 / (1 + x)).toFixed(4)}`);
}
// First-order stepping error at cfl 0.1 is twice the halving change.
say(`first-order stepping error at cfl 0.1 from equal-start x_G: ${(2 * 1.7915).toFixed(2)}% to ${(2 * 2.6259).toFixed(2)}% (fixed-time reading would say ${(2 * 2.7508).toFixed(2)}% to ${(2 * 3.5147).toFixed(2)}%)`);

// 4. Oracle demand per boundary cell by class, case C v7 (class-shares.log): share / time-mean count.
const shares = { basal: [29.62, 331.1], prism: [43.64, 402.4], inhibited: [0, 95.0], rough: [26.74, 68.8] };
const perCell = Object.fromEntries(Object.entries(shares).map(([k, [s, n]]) => [k, s / n]));
const nAll = Object.values(shares).reduce((a, [, n]) => a + n, 0);
say(`case C v7 per-cell demand relative to a basal cell: prism ${(perCell.prism / perCell.basal).toFixed(2)}, rough ${(perCell.rough / perCell.basal).toFixed(2)}, inhibited 0; rough cells ${(68.8 / nAll * 100).toFixed(1)}% and inhibited ${(95.0 / nAll * 100).toFixed(1)}% of ${nAll.toFixed(1)} boundary cells (time means)`);
say(`node ${process.version}`);
