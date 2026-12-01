// SCRATCH: floor plateaus in V4 probe runs (not evidence). A floor plateau is a basal-up top terrace
// that touches the axis while another basal-up top terrace lies higher (the rim top): the centre of
// the hollow floor completed a layer first, so its next row became a top terrace under the facet law
// while the ring around it still fills at coefficient one. Usage: node plateaus.mts <run.json> ...
import { readFileSync } from "node:fs";

const um = 1e-6;
for (const path of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(path, "utf8"));
  const h = r.grid.h;
  const hist = r.terraceHistory as Array<{ t: number; top: Array<[number, number, number, number]> }>;
  let tPlateau = 0;
  let episodes = 0;
  let inEpisode = false;
  let maxWidth = 0;
  let tHollow = 0; // time with a rim top above an axis-touching floor (any)
  for (let k = 0; k < hist.length; k++) {
    const e = hist[k]!;
    const dt = (k + 1 < hist.length ? hist[k + 1]!.t : r.time) - e.t;
    const basal = e.top.filter((x) => x[0] === 1);
    if (basal.length === 0) continue;
    const highest = Math.max(...basal.map((x) => x[1]));
    const plateau = basal.find((x) => x[2] === 0 && x[1] < highest);
    if (plateau !== undefined) {
      tPlateau += dt;
      maxWidth = Math.max(maxWidth, plateau[3] - plateau[2] + 1);
      if (!inEpisode) episodes++;
      inEpisode = true;
    } else inEpisode = false;
    if (basal.some((x) => x[2] > 0)) tHollow += dt;
  }
  console.log(
    `${path.split(/[\\/]/).pop()}: h ${h / um} um; floor-plateau top terrace present ${tPlateau.toFixed(3)} s of ${r.time} s (${((100 * tPlateau) / r.time).toFixed(1)}%), ` +
      `${episodes} episodes, widest ${maxWidth} cells (${((maxWidth * h) / um).toFixed(2)} um); rim top off the axis ${tHollow.toFixed(3)} s`,
  );
}
