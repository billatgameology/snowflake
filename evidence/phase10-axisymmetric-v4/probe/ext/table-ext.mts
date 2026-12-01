// SCRATCH: the probe extension's tables (not evidence). Per-grid rows for the uniform-facet (v4u) and
// constant (v4k) arms at t = 4 s (readout) and t = 8 s, with the probe's differences between grids,
// (fine - coarse)/fine, the increments, the growth-relative differences and the observed order
// p = log2(d1/d2), d1 = f(2h) - f(4h), d2 = f(h) - f(2h) (sign kept, as ../table.mts); the end-face
// surface values, hollow timing and core margins; the implementation checks; the three arms side by
// side; a core-size diagnostic for v4u; costs. Usage: node table-ext.mts <ext dir>
import { readFileSync, existsSync, writeFileSync } from "node:fs";

const um = 1e-6;
const ext = process.argv[2] as string;
const outPath = process.argv[3]; // optional: write the table here (UTF-8) as well as to stdout
const dir = `${ext}\\runs`;
const probeRuns = "C:\\Users\\biao3\\AppData\\Local\\Temp\\claude\\b9bb4fea776bc6e1\\ec92fa2b-049f-4a62-925c-c3d0369768ff\\scratchpad\\v4-probe\\runs";
const load = (path: string) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null);
// Logs redirected by Windows PowerShell 5.1 are UTF-16LE with a BOM; others UTF-8, with or without a BOM.
const text = (path: string) => {
  if (!existsSync(path)) return `(missing: ${path})`;
  const buf = readFileSync(path);
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString("utf16le").trim();
  const s = buf.toString("utf8");
  return (s.charCodeAt(0) === 0xfeff ? s.slice(1) : s).trim();
};
const fmt = (x: number, d = 4) => x.toFixed(d);
const pct = (x: number) => `${(100 * x).toFixed(2)}%`;
const sgn = (x: number, d = 4) => `${x >= 0 ? "+" : ""}${x.toFixed(d)}`;
const out: string[] = [];
const say = (s: string) => out.push(s);

type View = { h: number; shape: any; c: any; endFace: any; margin: any; status: string; grid: any };
function view(r: any, at: "4" | "8"): View {
  const q = at === "4" ? r.readout : r;
  return { h: r.grid.h, shape: q.shape, c: q, endFace: q.endFace, margin: q.margin, status: r.status, grid: r.grid };
}
const keys: Array<[string, (s: any) => number]> = [
  ["L", (s) => s.halfLengthM],
  ["R0", (s) => s.equatorRadiusM],
  ["Rmax", (s) => s.maxRadiusM],
  ["D", (s) => s.hollowDepthM],
  ["V", (s) => s.volumeM3],
  ["H0", (s) => s.axisHeightM],
];
const unit = (name: string, x: number) => (name === "V" ? `${sgn(x / um ** 3, 2)} um3` : `${sgn(x / um, 4)} um`);
const topLayer = (tops: number[]) => {
  const jmax = Math.max(...tops);
  const cols = tops.map((t, i) => (t === jmax ? i : -1)).filter((i) => i >= 0);
  return { width: cols.length, from: cols[0] as number, to: cols[cols.length - 1] as number };
};

function block(title: string, rows: View[], isNewton: boolean): void {
  say(`\n=== ${title}`);
  say(
    "h(um) cells(n) core     solves compl Newton(max)   PCG-it rst  wall(s) ms/solve  L(um)   H0(um)  D(um)   R0(um)  Rmax(um) V(um3)   D/h    maxOuter  maxBal    ledger     nonPos minSigmaP status",
  );
  for (const v of rows) {
    const s = v.shape;
    const c = v.c;
    say(
      `${fmt(v.h / um, 2).padStart(5)} ${String(v.grid.n).padStart(7)}  ${`${v.grid.coreCellsR}x${v.grid.coreCellsZ}`.padEnd(7)} ` +
        `${String(c.solves).padStart(6)} ${String(c.events).padStart(5)} ${(isNewton ? `${c.newtonSteps}(${c.maxNewton})` : "n/a").padStart(11)} ${String(c.iterations).padStart(8)} ${String(c.restarts).padStart(3)} ` +
        `${fmt(c.wallS, 1).padStart(8)} ${fmt(c.meanSolveMs, 1).padStart(8)}  ${fmt(s.halfLengthM / um)}  ${fmt(s.axisHeightM / um)}  ${fmt(s.hollowDepthM / um)}  ${fmt(s.equatorRadiusM / um)}  ${fmt(s.maxRadiusM / um)}  ` +
        `${fmt(s.volumeM3 / um ** 3, 2).padStart(7)}  ${fmt(s.hollowDepthM / v.h, 2).padStart(5)}  ${c.maxOuterFinal.toExponential(2)}  ${c.maxBalance.toExponential(2)}  ${c.ledger.imbalanceOverStart.toExponential(2).padStart(9)}  ` +
        `${String(c.nonPositive).padStart(5)}  ${(100 * c.minSigmaP).toFixed(4)}%  ${v.status}`,
    );
  }
  for (let k = 1; k < rows.length; k++) {
    const a = (rows[k - 1] as View).shape;
    const b = (rows[k] as View).shape;
    const hc = (rows[k - 1] as View).h / um;
    const hf = (rows[k] as View).h / um;
    say(`  ${hc} -> ${hf} um, (fine - coarse)/fine: ${keys.map(([name, f]) => `${name} ${pct((f(b) - f(a)) / f(b))}`).join(", ")}`);
    const growthL = (b.halfLengthM - a.halfLengthM) / (b.halfLengthM - 4 * um);
    const growthR = (b.equatorRadiusM - a.equatorRadiusM) / (b.equatorRadiusM - 2 * um);
    say(`  ${hc} -> ${hf} um, growth-relative (fine - coarse)/(fine - start): (L - 4 um) ${pct(growthL)}, (R0 - 2 um) ${pct(growthR)}`);
    say(`  ${hc} -> ${hf} um, increments (fine - coarse): ${keys.map(([name, f]) => `${name} ${unit(name, f(b) - f(a))}`).join(", ")}`);
  }
  for (let k = 2; k < rows.length; k++) {
    const a = (rows[k - 2] as View).shape;
    const b = (rows[k - 1] as View).shape;
    const c = (rows[k] as View).shape;
    const parts = keys.map(([name, f]) => {
      const ratio = (f(b) - f(a)) / (f(c) - f(b));
      return `${name} ${ratio > 0 ? Math.log2(ratio).toFixed(2) : "sign change"}`;
    });
    say(`  observed order over ${(rows[k - 2] as View).h / um}, ${(rows[k - 1] as View).h / um}, ${(rows[k] as View).h / um} um: ${parts.join(", ")}`);
  }
  for (const v of rows) {
    const ef = v.endFace;
    const sv = (x: any) => (x.s === null ? "-" : `${(100 * x.s).toFixed(4)}%`);
    const tl = topLayer(v.shape.tops);
    say(
      `  h ${v.h / um} um end face: centre (${ef.centre.i},${ef.centre.j}) s ${sv(ef.centre)} [cell value ${(100 * ef.centre.sigmaP).toFixed(4)}%, F ${ef.centre.F.toFixed(3)}]; ` +
        `corner (${ef.corner.i},${ef.corner.j}) s ${sv(ef.corner)} [cell value ${(100 * ef.corner.sigmaP).toFixed(4)}%, F ${ef.corner.F.toFixed(3)}]; corner/centre ${(ef.corner.s / ef.centre.s).toFixed(3)}; ` +
        `top layer ${tl.width} cells (i ${tl.from}..${tl.to}, ${fmt((tl.width * v.h) / um, 2)} um); completed-cell hollow ${ef.completedHollowCells} cells; ` +
        `core margin r ${fmt(v.margin.marginRM / um, 2)} um, z ${fmt(v.margin.marginZM / um, 2)} um${v.margin.marginRM < 3 * um - 1e-12 || v.margin.marginZM < 3 * um - 1e-12 ? " (UNDER 3 um)" : ""}`,
    );
  }
}

say("V4 probe extension: tables (scratch, not evidence). Case: -5 C, 101325 Pa, sigma_inf 0.01, M1 (core, unchanged), start cylinder r 2 um and");
say("half-length 4 um by cell-centre fill, uniform core 6.4 x 10.4 um, stretched to 1200 um in r and z with a monopole on both outer faces,");
say("exact event stepping to 8 s with a 4 s readout taken without changing the trajectory. Measures as the probe: H_i top edge of column i's");
say("highest filled cell plus h times the fill of the cell above; L = max H_i; H0 = H_0; D = L - H0; R0 outer edge of row 0 plus h times the");
say("fill beyond; Rmax = max over rows; V both halves, completed plus partial. End face (completed cells only): centre = the cell above column");
say("0's highest filled cell; corner = the cell above the highest filled row at its largest radius (on a hollow, the rim top's outer cell).");
say("Core margin = core edge minus the outer edge of the farthest filled or partly filled cell (the brief's check 13 asks for 3 um at 8 s).");

say("\n=== implementation checks");
say(text(`${ext}\\selftest-ext.log`));
for (const path of [`${ext}\\regress-tt-0p4.log`, `${dir}\\regress-tt-0p2.log`]) {
  say(text(path).split(/\r?\n/).filter((l) => l.startsWith("h ")).join("\n"));
}
for (const tag of ["v4u", "v4k"]) for (const g of ["0p4", "0p2", "0p1"]) say(text(`${dir}\\cross-${tag}-${g}.log`));

const arms: Array<[string, string, boolean]> = [
  ["uniform-facet basal M1, window F everywhere (v4u)", "v4u", true],
  ["constant alphaHK 0.1, window F (v4k)", "v4k", false],
];
for (const [label, tag, isNewton] of arms) {
  const rs = ["0p4", "0p2", "0p1"].map((g) => load(`${dir}\\${tag}-${g}.json`)).filter((r) => r !== null);
  for (const at of ["4", "8"] as const) {
    block(`${label}: t = ${at} s (sigma_inf 1%, -5 C, 101325 Pa, M1, start r 2 um / half-length 4 um, exact event stepping)`, rs.map((r) => view(r, at)), isNewton);
  }
  for (const r of rs) {
    const hl = r.hollow;
    const t = (x: number | null) => (x === null ? "never" : `${x.toFixed(3)} s`);
    const firstAt = (depthUm: number) => {
      const s = (r.samples as any[]).find((x) => x.D >= depthUm * um);
      return s === undefined ? "never" : `${s.t.toFixed(3)} s`;
    };
    say(
      `  ${tag} h ${r.grid.h / um} um hollow timing (per-solve samples at the start of each step): first D > 0 at ${t(hl.firstDPositiveS)}, first D >= h at ${t(hl.firstDOneCellS)}, ` +
        `first completed-cell hollow at ${t(hl.firstCompletedHollowS)}; D <= 0 again after that: ${t(hl.lastDNonPositiveAfterFirstS)}; D > 0 in ${hl.samplesDPositive} of ${hl.samples} samples; ` +
        `first D >= 0.1 um at ${firstAt(0.1)}, >= 0.2 um at ${firstAt(0.2)}, >= 0.4 um at ${firstAt(0.4)}, >= 0.8 um at ${firstAt(0.8)}`,
    );
  }
}

say("\n=== the three arms side by side (top-terrace: the probe's exact runs; v4u and v4k: this extension)");
for (const at of ["4", "8"] as const) {
  for (const g of [["0.4", "0p4"], ["0.2", "0p2"], ["0.1", "0p1"]] as Array<[string, string]>) {
    const tt = load(`${probeRuns}\\h${g[0]}-s1-t${at}-K1.json`);
    const u = load(`${dir}\\v4u-${g[1]}.json`);
    const k = load(`${dir}\\v4k-${g[1]}.json`);
    const sh = (x: any) => (x === null ? null : at === "4" ? x.readout.shape : x.shape);
    const fmtS = (s: any) =>
      s === null ? "missing" : `L ${fmt(s.halfLengthM / um)} D ${fmt(s.hollowDepthM / um)} R0 ${fmt(s.equatorRadiusM / um)} Rmax ${fmt(s.maxRadiusM / um)} V ${fmt(s.volumeM3 / um ** 3, 2)}`;
    say(`  t ${at} s, h ${g[0]} um: top-terrace ${fmtS(tt === null ? null : tt.shape)} | uniform-facet ${fmtS(sh(u))} | constant ${fmtS(sh(k))}`);
  }
}

// Core-size diagnostic for v4u (not a registered row): core 8.0 x 12.0 um, extent unchanged.
const core8 = ["0p4", "0p2", "0p1"].map((g) => [g, load(`${dir}\\v4u-${g}.json`), load(`${dir}\\v4u-core8x12-${g}.json`)] as const).filter((x) => x[2] !== null);
if (core8.length > 0) {
  say("\n=== diagnostic: v4u with core 8.0 x 12.0 um (extent 1200 um unchanged) against the 6.4 x 10.4 um rows, (large - small)/large");
  for (const at of ["4", "8"] as const) {
    for (const [g, a, b] of core8) {
      const sa = at === "4" ? a.readout.shape : a.shape;
      const sb = at === "4" ? b.readout.shape : b.shape;
      const mb = at === "4" ? b.readout.margin : b.margin;
      say(
        `  t ${at} s, h ${g.replace("p", ".")} um: ${keys.map(([name, f]) => `${name} ${pct((f(sb) - f(sa)) / f(sb))}`).join(", ")}; ` +
          `large-core L ${fmt(sb.halfLengthM / um)} D ${fmt(sb.hollowDepthM / um)} R0 ${fmt(sb.equatorRadiusM / um)} Rmax ${fmt(sb.maxRadiusM / um)}; its core margin r ${fmt(mb.marginRM / um, 2)} um, z ${fmt(mb.marginZM / um, 2)} um; ` +
          `solves ${at === "4" ? b.readout.solves : b.solves} vs ${at === "4" ? a.readout.solves : a.solves}`,
      );
    }
  }
}

say("\n=== costs (this host, Node " + (load(`${dir}\\v4u-0p1.json`) ? "v24.13.1" : "?") + "; non-transferable, Rule 11)");
for (const tag of ["v4u", "v4k"]) {
  for (const g of ["0p4", "0p2", "0p1"]) {
    const r = load(`${dir}\\${tag}-${g}.json`);
    if (r === null) continue;
    say(
      `  ${tag}-${g}: to 4 s ${fmt(r.readout.wallS, 1)} s (${r.readout.solves} solves), to 8 s ${fmt(r.wallS, 1)} s (${r.solves} solves, mean ${fmt(r.meanSolveMs, 1)} ms per solve, ` +
        `${r.iterations} PCG iterations, ${(r.iterations / r.solves).toFixed(0)} per solve)`,
    );
  }
}
console.log(out.join("\n"));
if (outPath !== undefined) writeFileSync(outPath, `${out.join("\n").replace(/\r\n/g, "\n")}\n`);
