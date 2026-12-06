// Executed support for the stop discussion (check 3), using the repository's own lattice operators.
// (a) Under the generators isD6hInvariantSet checks (rot60, mirror, zmirror about the centre site),
//     which lattice offsets have orbits of size 2? Claim: exactly the on-axis pairs (0, 0, +-d), d != 0.
// (b) For an in-plane squared distance n = di^2 + di*dj + dj^2, the hex distance h = max(|di|, |dj|,
//     |di+dj|) of any lattice point with squared distance <= n is at most H(n), and a point with
//     squared distance exactly n has h >= ceil(sqrt(n)). Brute force over the 81-cell plane.
import { pathToFileURL } from "node:url";

const REPO = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const lattice = await import(pathToFileURL(`${REPO}/core/src/lattice.ts`).href);
const { rot60, mirror, zmirror, hexDistance, cartesian } = lattice;

const N = 81;
const c = 40;
const key = (i, j, k) => `${i},${j},${k}`;
function orbit(i, j, k) {
  const seen = new Set([key(i, j, k)]);
  const queue = [[i, j, k]];
  while (queue.length > 0) {
    const [a, b, d] = queue.pop();
    const images = [[...rot60(a, b, c, c), d], [...mirror(a, b, c, c), d], [a, b, zmirror(d, c)]];
    for (const [x, y, z] of images) {
      const name = key(x, y, z);
      if (!seen.has(name)) {
        seen.add(name);
        queue.push([x, y, z]);
      }
    }
  }
  return seen.size;
}
// (a) Scan a window large enough to include every offset up to |d| = 30 in-plane and axially.
const sizes = new Map();
const sizeTwo = [];
for (let di = -30; di <= 30; di++) {
  for (let dj = -30; dj <= 30; dj++) {
    for (let dk = -30; dk <= 30; dk++) {
      const size = orbit(c + di, c + dj, c + dk);
      sizes.set(size, (sizes.get(size) ?? 0) + 1);
      if (size === 2) sizeTwo.push([di, dj, dk]);
    }
  }
}
const allSizeTwoOnAxis = sizeTwo.every(([di, dj, dk]) => di === 0 && dj === 0 && dk !== 0);
console.log(`(a) orbit sizes over offsets |di|,|dj|,|dk| <= 30: ${JSON.stringify([...sizes.entries()].sort((x, y) => x[0] - y[0]))}`);
console.log(`(a) size-2 orbits: ${sizeTwo.length} offsets, all on the axis with dk != 0: ${allSizeTwoOnAxis}`);

// (b) In-plane bounds by brute force over the 81 x 81 plane (|di|, |dj| <= 40).
for (const n of [444, 625]) {
  let largestH = -1;
  let leastHAtN = Infinity;
  let largestHAtN = -1;
  for (let di = -40; di <= 40; di++) {
    for (let dj = -40; dj <= 40; dj++) {
      const squared = di * di + di * dj + dj * dj;
      const h = hexDistance(di, dj);
      const [x, y] = cartesian(di, dj, 0);
      if (Math.abs(x * x + y * y - squared) > 1e-9) throw new Error("embedding disagrees with di^2+di*dj+dj^2");
      if (squared <= n) largestH = Math.max(largestH, h);
      if (squared === n) {
        leastHAtN = Math.min(leastHAtN, h);
        largestHAtN = Math.max(largestHAtN, h);
      }
    }
  }
  console.log(
    `(b) n = ${n} (distance ${String(Math.sqrt(n))}): largest hex distance with squared distance <= n is ${largestH} ` +
      `(i/j span <= ${2 * largestH + 1}); points at exactly n have hex distance ${leastHAtN}..${largestHAtN} ` +
      `(so the set's largest hex distance >= ${leastHAtN}, i/j span >= ${2 * leastHAtN + 1}); guard threshold ${String(0.65 * 81)}`,
  );
}
