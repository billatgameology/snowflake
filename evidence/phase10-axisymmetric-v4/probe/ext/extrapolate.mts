// SCRATCH arithmetic for the drafter (not evidence, not a forecast): from the three measured grids of
// each extension arm, the (0.1, 0.05) pair that would follow if the last increment repeated with the
// observed order over 0.4, 0.2, 0.1 um (p from the table), or with order zero (the same increment).
// Usage: node extrapolate.mts <runs dir>
import { readFileSync } from "node:fs";

const um = 1e-6;
const dir = process.argv[2] as string;
const load = (n: string) => JSON.parse(readFileSync(`${dir}\\${n}.json`, "utf8"));
const lines: string[] = [];
for (const tag of ["v4u", "v4k"]) {
  const rs = ["0p4", "0p2", "0p1"].map((g) => load(`${tag}-${g}`));
  for (const at of ["4", "8"]) {
    for (const [name, f] of [
      ["L", (s: any) => s.halfLengthM],
      ["R0", (s: any) => s.equatorRadiusM],
      ["D", (s: any) => s.hollowDepthM],
      ["V", (s: any) => s.volumeM3],
    ] as Array<[string, (s: any) => number]>) {
      const v = rs.map((r) => f(at === "4" ? r.readout.shape : r.shape));
      const [a, b, c] = v as [number, number, number];
      const d1 = b - a;
      const d2 = c - b;
      const ratio = d1 / d2;
      const p = ratio > 0 ? Math.log2(ratio) : NaN;
      const scale = name === "V" ? um ** 3 : um;
      const next = (q: number) => d2 / 2 ** q;
      const pair = (q: number) => next(q) / (c + next(q));
      lines.push(
        `${tag} t ${at} s ${name}: 0.4/0.2/0.1 um ${(a / scale).toFixed(4)}, ${(b / scale).toFixed(4)}, ${(c / scale).toFixed(4)}; increments ${(d1 / scale).toFixed(4)}, ${(d2 / scale).toFixed(4)}; ` +
          `observed order ${Number.isNaN(p) ? "sign change" : p.toFixed(2)}; ` +
          (Number.isNaN(p) ? "" : `at that order the next increment ${(next(p) / scale).toFixed(4)} and the (0.1, 0.05) pair ${(100 * pair(p)).toFixed(2)}%; `) +
          `at order 0 (same increment) ${(100 * pair(0)).toFixed(2)}%; at order 1 ${(100 * pair(1)).toFixed(2)}%`,
      );
    }
  }
}
console.log(lines.join("\n"));
