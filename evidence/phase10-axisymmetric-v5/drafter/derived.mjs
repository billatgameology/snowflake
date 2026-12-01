// Drafter's arithmetic for the V5 protocol draft (scratch). Inputs are copied from
// v5-protocol/map-probe.md (Tables A1, A2, B1-B4, C1, C2) and v5-probe logs; outputs feed the
// forecast ranges and a few quoted derived numbers. No solver code is imported.
const out = [];
const say = (s) => { out.push(s); console.log(s); };

say(`float64 bound: |1.1 - 1| = ${Math.abs(1.1 - 1)} <= 0.1 ? ${Math.abs(1.1 - 1) <= 0.1}; |0.9 - 1| = ${Math.abs(0.9 - 1)} <= 0.1 ? ${Math.abs(0.9 - 1) <= 0.1}`);

// Clipped excess as a fraction of the demand integral (Table A2).
say(`clip/demand case C v7 ${(108.344042799358 / 3103.734010549134 * 100).toFixed(4)}%, case A v7 ${(58.49296447859518 / 1551.7465914941736 * 100).toFixed(4)}%`);

// Partial fill as a fraction of the geometric mass at t1 (Table A3: attached + partial).
const t1Parts = [["case C v7", 823, 178.7631551330707], ["case C v6", 841, 159.75589654289695], ["case A v7", 391, 116.78093861356935], ["case A v6", 413, 88.69057416183827]];
say(`partial / m1 at t1: ${t1Parts.map(([n, a, p]) => `${n} ${(p / (a + p) * 100).toFixed(2)}%`).join("; ")}`);

// Literal reading against the finest grid, case C v7 (Table B1).
const c7 = { b: [0.912053, 0.969166, 1.003784, 1.024189], p: [0.904206, 0.960894, 0.995218, 1.015429] };
for (const k of ["b", "p"]) {
  const v = c7[k];
  say(`case C v7 ${k}: 0.35 below 0.04375 by ${((v[3] - v[0]) / v[3] * 100).toFixed(2)}%; increments ${[1, 2, 3].map((i) => ((v[i] - v[i - 1]) * 100).toFixed(4)).join(", ")}; orders ${[2, 3].map((i) => Math.log2((v[i - 1] - v[i - 2]) / (v[i] - v[i - 1])).toFixed(3)).join(", ")}; oracle error estimate ${((1 / v[3] - 1) * 100).toFixed(4)}%`);
}

// F5b thresholds: ratio / (1 + x).
const xBelow090 = (r) => (r / 0.9 - 1) * 100;
say(`F5b: below 0.90 at 0.35 needs x > ${xBelow090(c7.b[0]).toFixed(4)}% (basal), ${xBelow090(c7.p[0]).toFixed(4)}% (prism); 0.04375 <= 1.02 needs x >= ${((c7.b[3] / 1.02 - 1) * 100).toFixed(4)}% (basal); >= 0.95 needs x <= ${((c7.p[3] / 0.95 - 1) * 100).toFixed(4)}% (prism)`);
for (const x of [0.02, 0.0275, 0.04]) {
  say(`  at x ${x}: 0.35 ${(c7.b[0] / (1 + x)).toFixed(4)} / ${(c7.p[0] / (1 + x)).toFixed(4)}; 0.04375 ${(c7.b[3] / (1 + x)).toFixed(4)} / ${(c7.p[3] / (1 + x)).toFixed(4)}`);
}

// Held-out extrapolations and the next increments each range admits.
function held(name, v, lo, hi) {
  const i1 = v[1] - v[0];
  const i2 = v[2] - v[1];
  const q = i2 / i1;
  say(`${name}: values ${v.join(", ")}; increments ${(i1 * 100).toFixed(4)}, ${(i2 * 100).toFixed(4)} points; ratio ${q.toFixed(4)}; ` +
    `next by ratio ${(v[2] + i2 * q).toFixed(4)}; next if repeated ${(v[2] + i2).toFixed(4)}; range ${lo} to ${hi} admits next increments ${((lo - v[2]) * 100).toFixed(4)} to ${((hi - v[2]) * 100).toFixed(4)} points`);
}
held("case C v6 basal", [1.035878, 1.108671, 1.149899], 1.15, 1.20);
held("case C v6 prism", [1.026633, 1.099046, 1.139969], 1.15, 1.20);
held("case A v6 basal", [1.210598, 1.314970, 1.371050], 1.38, 1.44);
held("case A v6 prism", [0.979883, 1.069581, 1.116981], 1.12, 1.17);
held("case A v7 basal (topup)", [0.990012, 1.060374, 1.107921], 1.13, 1.15);
held("case A v7 prism (topup)", [0.805992, 0.866648, 0.905873], 0.92, 0.94);
say(`case A v7 centre 0.0875 minus topup: basal ${((1.120442 - 1.107921) * 100).toFixed(4)}, prism ${((0.916047 - 0.905873) * 100).toFixed(4)} points (start +2.8739%)`);

// Centre-start sensitivity at 0.35 um (Tables B1-B4): centre minus topup, points.
const pairs = [["C v7 0.35", 0.923821, 0.912053], ["C v7 0.175", 0.951654, 0.969166], ["C v6 0.35", 1.066235, 1.035878], ["A v7 0.35", 0.971883, 0.990012], ["A v6 0.35", 1.261146, 1.210598], ["A v6 0.175", 1.327333, 1.314970]];
say(`centre minus topup (basal), points: ${pairs.map(([n, c, t]) => `${n} ${((c - t) * 100).toFixed(4)}`).join("; ")}`);

// Costs (Tables C1, C2; V4 item 9).
const oracle = [877.0, 586.2, 427.5, 393.3];
say(`oracle walls sum ${oracle.reduce((a, b) => a + b, 0).toFixed(1)} s; v5s-c7 estimate ${(877.0 * 1.378).toFixed(0)} to ${(877.0 * 1.698).toFixed(0)} s`);
const topup = [0.7, 0.6, 6.0, 6.1, 62.3, 62.1, 846.3, 840.9, 0.8, 0.7, 6.6, 6.8, 68.2, 71.0, 0.5, 0.4, 3.5, 3.4, 31.1, 26.8, 0.4, 0.4, 3.4, 3.0, 30.8, 27.2];
const centre = [0.7, 0.6, 5.9, 5.6];
const tSum = topup.reduce((a, b) => a + b, 0);
const cSum = centre.reduce((a, b) => a + b, 0);
say(`measured topup rows ${tSum.toFixed(1)} s; control (a) ${cSum.toFixed(1)} s`);
const lo = tSum + cSum + 1780 + 740 + 740 + 2284.0 + 1210;
const hi = tSum + cSum + 1890 + 790 + 790 + 2284.0 + 1490;
say(`roster before control (b): ${lo.toFixed(0)} to ${hi.toFixed(0)} s = ${(lo / 3600).toFixed(2)} to ${(hi / 3600).toFixed(2)} core-hours; with control (b) at 1800 s: ${((hi + 1800) / 3600).toFixed(2)}`);
const v4coarse = [1.1, 10.9, 124.4, 1.2, 11.0, 123.4, 0.4, 4.7, 58.3];
const v4c = v4coarse.reduce((a, b) => a + b, 0);
say(`check 11: V1-V3 147.3 s + V1b 295.8 s + V4 nine coarse ${v4c.toFixed(1)} s = ${(147.3 + 295.8 + v4c).toFixed(1)} s`);
say(`V4 four finest rows: ${((30 + 31 + 12 + 3) / 60).toFixed(2)} to ${((34 + 31 + 14 + 3) / 60).toFixed(2)} core-hours`);
say(`node ${process.version}`);
