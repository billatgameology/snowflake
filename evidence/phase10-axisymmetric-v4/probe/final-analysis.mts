// SCRATCH: rebuild a V4 probe run's final crystal, solve it once, and report the rim top, the floor,
// the outer prism face and the window area factors near the rim (not evidence).
// Usage: node final-analysis.mts <run.json> ...
import { readFileSync } from "node:fs";
import { axi, core, classify, makeCase, solveMixed, BASAL_UP, KINK, PRISM_OUT, LAW_BASAL, LAW_PRISM, LAW_ONE } from "./v4lib.mts";

const um = 1e-6;
for (const path of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(path, "utf8"));
  const o = r.options;
  const { grid } = makeCase(o);
  const nr = grid.nr;
  const n = grid.nr * grid.nz;
  const h = grid.cellSizeM;
  const filled = new Uint8Array(n);
  for (const [i, j] of r.finalCrystal.filledCells as Array<[number, number]>) filled[i + nr * j] = 1;
  const physics = axi.axiPhysics({ tempC: o.tempC, pressurePa: o.pressurePa, sigmaInfinity: o.sigmaInf });
  const outer = { side: "monopole", top: "monopole" };
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, outer, o.sigmaInf);
  const cl = classify(grid.nr, grid.nz, filled);
  const F = Float64Array.from(geometry.base.areaFactor as Float64Array);
  for (const p of geometry.boundaryCells as Int32Array) if (cl.terrace[p] === 1) F[p] = 1;
  const geom = { ...geometry, base: { ...geometry.base, areaFactor: F } };
  const laws = {
    basal: axi.facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, o.tempC),
    prism: axi.facetLaw({ kind: "uniform-facet", facet: "prism", set: "M1" }, o.tempC),
  };
  const res = solveMixed({ geom, physics, law: cl.law, laws, sigmaInf: o.sigmaInf }, new Float64Array(n));
  const s = res.closure.surface;
  const vk = physics.vKinMS as number;
  const vel = (p: number) => {
    const law = cl.law[p] as number;
    const a = law === LAW_ONE ? 1 : core.alphaHK(law === LAW_BASAL ? "basal" : "prism", o.tempC, s[p] as number, "M1");
    return vk * a * (s[p] as number);
  };
  // Rim top: the highest basal-up top run.
  let rim: any = null;
  let prismTop: any = null;
  let floor: any = null;
  for (const run of cl.runs) {
    if (run.kind === BASAL_UP && run.top && (rim === null || run.line > rim.line)) rim = run;
    if (run.kind === PRISM_OUT && run.top && (prismTop === null || run.b - run.a > prismTop.b - prismTop.a)) prismTop = run;
    if (run.kind === BASAL_UP && !run.top && run.a === 0 && (floor === null || run.line < floor.line)) floor = run;
  }
  console.log(`${path}`);
  console.log(`  h ${h / um} um, converged ${res.converged}, Newton ${res.newtonSteps}`);
  if (rim !== null) {
    const cells: string[] = [];
    for (let i = rim.a; i <= rim.b; i++) {
      const p = i + nr * rim.line;
      cells.push(`i${i}: s ${(100 * (s[p] as number)).toFixed(4)}% v ${(vel(p) / um).toFixed(3)} um/s`);
    }
    console.log(`  rim top (basal top terrace) row ${rim.line} i ${rim.a}..${rim.b}, width ${((rim.b - rim.a + 1) * h) / um} um: ${cells.join("; ")}`);
    // window F of the coefficient-one boundary cells within 3 cells of the rim top
    const near: string[] = [];
    for (const p of geometry.boundaryCells as Int32Array) {
      const i = p % nr;
      const j = (p - i) / nr;
      if (cl.law[p] !== LAW_ONE) continue;
      const di = i < rim.a ? rim.a - i : i > rim.b ? i - rim.b : 0;
      const dj = Math.abs(j - rim.line);
      if (di <= 3 && dj <= 3) {
        near.push(`(${i},${j}) ${cl.cls[p] === KINK ? "kink" : "cls" + String(cl.cls[p])} F ${(F[p] as number).toFixed(3)} s ${(100 * (s[p] as number)).toFixed(4)}%`);
      }
    }
    console.log(`  coefficient-one cells within 3 cells of the rim top: ${near.join("; ")}`);
  }
  if (prismTop !== null) {
    const pa = prismTop.line + nr * prismTop.a;
    const pb = prismTop.line + nr * prismTop.b;
    console.log(
      `  outer prism top terrace column ${prismTop.line} j ${prismTop.a}..${prismTop.b} (${((prismTop.b - prismTop.a + 1) * h) / um} um): s ${(100 * (s[pa] as number)).toFixed(4)}% .. ${(100 * (s[pb] as number)).toFixed(4)}%, v ${(vel(pa) / um).toFixed(3)} .. ${(vel(pb) / um).toFixed(3)} um/s`,
    );
  }
  if (floor !== null) {
    const pa = floor.a + nr * floor.line;
    const pb = floor.b + nr * floor.line;
    console.log(
      `  hollow floor (basal run from the axis, coefficient one) row ${floor.line} i 0..${floor.b} (${((floor.b + 1) * h) / um} um wide): s ${(100 * (s[pa] as number)).toFixed(4)}% .. ${(100 * (s[pb] as number)).toFixed(4)}%, v ${(vel(pa) / um).toFixed(3)} .. ${(vel(pb) / um).toFixed(3)} um/s; ` +
        `facet law would give v ${((vk * core.alphaHK("basal", o.tempC, s[pa] as number, "M1") * (s[pa] as number)) / um).toFixed(3)} um/s at the axis cell's s`,
    );
  }
  // F census on kink cells and on coefficient-one cells overall
  let kinkN = 0;
  let kinkSum = 0;
  let oneMin = Infinity;
  let oneMax = -Infinity;
  for (const p of geometry.boundaryCells as Int32Array) {
    if (cl.law[p] !== LAW_ONE) continue;
    oneMin = Math.min(oneMin, F[p] as number);
    oneMax = Math.max(oneMax, F[p] as number);
    if (cl.cls[p] === KINK) {
      kinkN++;
      kinkSum += F[p] as number;
    }
  }
  console.log(`  coefficient-one cells: F in [${oneMin.toFixed(3)}, ${oneMax.toFixed(3)}]; kink cells ${kinkN}, mean F ${(kinkSum / Math.max(1, kinkN)).toFixed(3)}; prism law cells ${cl.law.filter((x) => x === LAW_PRISM).length}, basal law cells ${cl.law.filter((x) => x === LAW_BASAL).length}`);
}
