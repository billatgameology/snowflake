// SCRATCH: build the facts list (one number per fact, with file and line) from the extension's logs.
// Usage: node facts.mts <ext dir> <out.json>
import { readFileSync, writeFileSync } from "node:fs";

const ext = process.argv[2] as string;
const outPath = process.argv[3] as string;
const facts: Array<{ topic: string; fact: string; locator: string }> = [];
const add = (topic: string, fact: string, file: string, line: number) => facts.push({ topic, fact, locator: `${file} line ${line}` });
const readLines = (path: string) => {
  const buf = readFileSync(path);
  const s = buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe ? buf.subarray(2).toString("utf16le") : buf.toString("utf8").replace(/^﻿/, "");
  return s.split(/\r?\n/);
};

// table.log
const tablePath = `${ext}\\table.log`;
const T = readLines(tablePath);
let arm = "";
let at = "";
for (let k = 0; k < T.length; k++) {
  const line = T[k] as string;
  const n = k + 1;
  const head = line.match(/^=== (uniform-facet|constant)[^:]*: t = (\d) s/);
  if (head) {
    arm = head[1] === "uniform-facet" ? "v4u" : "v4k";
    at = head[2] as string;
    continue;
  }
  if (line.startsWith("=== the three arms") || line.startsWith("=== diagnostic") || line.startsWith("=== costs")) arm = "";
  const row = line.match(/^\s(0\.\d0)\s+(\d+)\s+(\S+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\d+)\s+(\S+)\s+(\S+)$/);
  if (arm !== "" && row) {
    const [, h, , , solves, compl, newton, pcg, rst, wall, , L, H0, D, R0, Rmax, V, , maxOuter, maxBal, ledger, nonPos, minS] = row as unknown as string[];
    const topic = `${arm} h ${Number(h)} um at ${at} s`;
    add(topic, `L = ${L} um`, tablePath, n);
    add(topic, `H_0 = ${H0} um`, tablePath, n);
    add(topic, `D = ${D} um`, tablePath, n);
    add(topic, `R0 = ${R0} um`, tablePath, n);
    add(topic, `Rmax = ${Rmax} um`, tablePath, n);
    add(topic, `V = ${V} um3 (both halves)`, tablePath, n);
    add(topic, `solves = ${solves}`, tablePath, n);
    add(topic, `completions = ${compl}`, tablePath, n);
    if (newton !== "n/a") {
      const m = (newton as string).match(/^(\d+)\((\d+)\)$/);
      add(topic, `Newton steps = ${m?.[1]}`, tablePath, n);
      add(topic, `largest Newton steps per solve = ${m?.[2]}`, tablePath, n);
    }
    add(topic, `PCG iterations = ${pcg}`, tablePath, n);
    add(topic, `PCG restarts = ${rst}`, tablePath, n);
    add(topic, `wall time = ${wall} s`, tablePath, n);
    add(topic, `largest outer measure = ${maxOuter} (limit ${arm === "v4u" ? "1e-11, Newton outer test" : "1e-12, solvePcg test"})`, tablePath, n);
    add(topic, `largest balance = ${maxBal} (limit 1e-9)`, tablePath, n);
    add(topic, `ledger imbalance over the start volume = ${ledger}`, tablePath, n);
    add(topic, `non-positive cell values = ${nonPos} (smallest boundary-cell sigma_P ${minS})`, tablePath, n);
    continue;
  }
  const pair = line.match(/^\s+(0\.\d) -> (0\.\d) um, \(fine - coarse\)\/fine: (.*)$/);
  if (arm !== "" && pair) {
    for (const part of (pair[3] as string).split(", ")) add(`${arm} pair ${pair[1]}->${pair[2]} um at ${at} s`, `(fine - coarse)/fine ${part}`, tablePath, n);
    continue;
  }
  const growth = line.match(/^\s+(0\.\d) -> (0\.\d) um, growth-relative[^:]*: (.*)$/);
  if (arm !== "" && growth) {
    for (const part of (growth[3] as string).split(", ")) add(`${arm} pair ${growth[1]}->${growth[2]} um at ${at} s`, `growth-relative difference ${part}`, tablePath, n);
    continue;
  }
  const inc = line.match(/^\s+(0\.\d) -> (0\.\d) um, increments \(fine - coarse\): (.*)$/);
  if (arm !== "" && inc) {
    for (const part of (inc[3] as string).split(", ")) add(`${arm} pair ${inc[1]}->${inc[2]} um at ${at} s`, `increment ${part}`, tablePath, n);
    continue;
  }
  const order = line.match(/^\s+observed order over 0\.4, 0\.2, 0\.1 um: (.*)$/);
  if (arm !== "" && order) {
    for (const part of (order[1] as string).split(", ")) add(`${arm} observed order at ${at} s`, `order ${part}`, tablePath, n);
    continue;
  }
  const face = line.match(/^\s+h (0\.\d) um end face: centre \((\d+),(\d+)\) s (\S+) .*?corner \((\d+),(\d+)\) s (\S+) .*?top layer (\d+) cells \(i (\d+)\.\.(\d+), (\S+) um\); completed-cell hollow (\d+) cells; core margin r (\S+) um, z (\S+) um/);
  if (arm !== "" && face) {
    const topic = `${arm} h ${face[1]} um at ${at} s, end face`;
    if (arm === "v4u") {
      add(topic, `surface value s at the end-face centre cell (${face[2]},${face[3]}) = ${face[4]}`, tablePath, n);
      add(topic, `surface value s at the end-face corner cell (${face[5]},${face[6]}) = ${face[7]}`, tablePath, n);
      add(topic, `rim top (highest completed layer) width = ${face[8]} cells (${face[11]} um)`, tablePath, n);
    }
    add(topic, `core margin in r = ${face[13]} um (z ${face[14]} um; check 13 asks 3 um at 8 s)`, tablePath, n);
    continue;
  }
  const hollow = line.match(/^\s+(v4u|v4k) h (0\.\d) um hollow timing.*first D > 0 at (\S+ s|never), first D >= h at (\S+ s|never).*first D >= 0\.1 um at (\S+ s|never), >= 0\.2 um at (\S+ s|never), >= 0\.4 um at (\S+ s|never), >= 0\.8 um at (\S+ s|never)/);
  if (hollow) {
    const topic = `${hollow[1]} h ${hollow[2]} um hollow timing`;
    const labels = ["first D > 0", "first D >= h", "first D >= 0.1 um", "first D >= 0.2 um", "first D >= 0.4 um", "first D >= 0.8 um"];
    const values = [hollow[3], hollow[4], hollow[5], hollow[6], hollow[7], hollow[8]];
    for (let q = 0; q < labels.length; q++) if (values[q] !== "never") add(topic, `${labels[q]} at t = ${values[q]}`, tablePath, n);
    continue;
  }
  const self = line.match(/^\((a|b)\) (uniform-facet basal|constant alphaHK 0\.1), my growth path's first solve .*?: (\d+) of (\d+) field entries differ/);
  if (self) {
    const grid = (T.slice(0, k).reverse().find((l) => l.startsWith("=== h ")) ?? "").match(/=== h (\S+) um/)?.[1];
    add(`self-test ${self[2]} h ${grid} um, first solve on the start cylinder vs solveSteady`, `${self[3]} of ${self[4]} field entries differ (bit for bit)`, tablePath, n);
    continue;
  }
  const second = line.match(/^\s+second route .*: diag (\d+), rhs (\d+), crystalG (\d+), off-diagonals (\d+) entries differ; its solvePcg field differs in (\d+) entries/);
  if (second) {
    const grid = (T.slice(0, k).reverse().find((l) => l.startsWith("=== h ")) ?? "").match(/=== h (\S+) um/)?.[1];
    add(`self-test constant operator second route h ${grid} um`, `${Number(second[1]) + Number(second[2]) + Number(second[3]) + Number(second[4])} operator entries and ${second[5]} field entries differ`, tablePath, n);
    continue;
  }
  const reg = line.match(/^h (0\.\d) um, (8 s end|4 s readout) vs (\S+): .*; (IDENTICAL.*)$/);
  if (reg) {
    add(`readout regression, top-terrace h ${reg[1]} um ${reg[2]}`, `0 differences against the probe's ${reg[3]} (shape, counts, maxima, ledger)`, tablePath, n);
    continue;
  }
  const cross = line.match(/^crosscheck (uniform-facet|constant) h (0\.\d) um to 8 s: my completion events (\d+).*mismatched events before t_end: (\d+)/);
  if (cross) {
    const topic = `trajectory cross-check vs growCrystal, ${cross[1]} h ${cross[2]} um to 8 s`;
    add(topic, `completion events compared = ${cross[3]}`, tablePath, n);
    add(topic, `mismatched events = ${cross[4]}`, tablePath, n);
    continue;
  }
  const diag = line.match(/^\s+t (\d) s, h (0\.\d) um: L (\S+)%, R0 (\S+)%, Rmax (\S+)%, D (\S+)%, V (\S+)%, H0 (\S+)%; .*its core margin r (\S+) um/);
  if (diag) {
    const changes = [diag[3], diag[4], diag[5], diag[6], diag[7], diag[8]].map((x) => Math.abs(Number(x)));
    const topic = `core diagnostic v4u core 8.0 x 12.0 um, h ${diag[2]} um at ${diag[1]} s`;
    add(topic, `largest change of L, R0, Rmax, D, V, H0 against the 6.4 x 10.4 um core = ${Math.max(...changes).toFixed(2)}%`, tablePath, n);
    add(topic, `core margin in r with the larger core = ${diag[9]} um`, tablePath, n);
    continue;
  }
  const cost = line.match(/^\s+(v4[uk]-0p\d): to 4 s (\S+) s \((\d+) solves\), to 8 s (\S+) s \((\d+) solves, mean (\S+) ms per solve/);
  if (cost) {
    add(`cost ${cost[1]}`, `wall time to the 4 s readout = ${cost[2]} s`, tablePath, n);
    add(`cost ${cost[1]}`, `wall time to 8 s = ${cost[4]} s`, tablePath, n);
    add(`cost ${cost[1]}`, `mean time per solve = ${cost[6]} ms`, tablePath, n);
  }
}

// extrapolate.log: the (0.1, 0.05) pair arithmetic.
const exPath = `${ext}\\extrapolate.log`;
const E = readLines(exPath);
for (let k = 0; k < E.length; k++) {
  const line = E[k] as string;
  const m = line.match(/^(v4[uk]) t (\d) s (L|R0|D|V): .*?observed order (\S+); (?:at that order the next increment (\S+) and the \(0\.1, 0\.05\) pair (\S+); )?at order 0 \(same increment\) (\S+); at order 1 (\S+)$/);
  if (!m) continue;
  const wanted = (m[1] === "v4u" && m[3] === "D") || (m[1] === "v4k" && m[2] === "8" && (m[3] === "L" || m[3] === "R0"));
  if (!wanted) continue;
  const topic = `extrapolated (0.1, 0.05) pair, ${m[1]} ${m[3]} at ${m[2]} s (arithmetic, not a measurement)`;
  if (m[6] !== undefined) add(topic, `at the observed order ${m[4]}: ${m[6]}`, exPath, k + 1);
  add(topic, `at order 0 (same increment): ${m[7]}`, exPath, k + 1);
}

// margins-tt.log: check 13's quantity on the probe's top-terrace rows.
const mtPath = `${ext}\\margins-tt.log`;
const M = readLines(mtPath);
for (let k = 0; k < M.length; k++) {
  const m = (M[k] as string).match(/^(h\S+-t8-\S+): outer edges .*; core margin r (\S+) um, z (\S+) um/);
  if (!m) continue;
  add(`check 13 margin on the probe's top-terrace row ${m[1]} at 8 s`, `core margin in r = ${m[2]} um`, mtPath, k + 1);
  add(`check 13 margin on the probe's top-terrace row ${m[1]} at 8 s`, `core margin in z = ${m[3]} um`, mtPath, k + 1);
}

// summary.txt: the estimates for 0.05 um (not measured).
const sPath = `${ext}\\summary.txt`;
const S = readLines(sPath);
for (let k = 0; k < S.length; k++) {
  const line = S[k] as string;
  if (line.includes("v4u-0p05 needs about")) add("estimate v4u-0p05 (not run, held out)", "about 3,560 solves", sPath, k + 1);
  if (line.includes("the probe's 520 ms per solve")) add("estimate v4u-0p05 (not run, held out)", "about 31 min to 8 s", sPath, k + 1);
  if (line.includes("v4k-0p05 needs about")) add("estimate v4k-0p05 (not run, held out)", "about 2,890 solves", sPath, k + 1);
  if (line.includes("about 240 to 290 ms")) add("estimate v4k-0p05 (not run, held out)", "about 12 to 14 min to 8 s", sPath, k + 1);
}
writeFileSync(outPath, JSON.stringify(facts, null, 1));
console.log(`${facts.length} facts`);
