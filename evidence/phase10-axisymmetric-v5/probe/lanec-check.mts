// SCRATCH: the discovery runner's aspect ratio (core aspectRatio, latticeExtents) on p2's snapshots
// around its first lattice extent of 21, to compare with lane C's committed terminal value 1.0.
import { readFileSync } from "node:fs";
const SNAP = "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/src-1fa4b6b";
const core: any = await import(`${SNAP}/core/src/index.ts`);
const dims = { nx: 48, ny: 48, nz: 48 };
const snaps = readFileSync("runs/p2-v6-m6-s906-n48/snapshots.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
const ev = readFileSync("runs/p2-v6-m6-s906-n48/events.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
for (const s of snaps) {
  const a = new Uint8Array(48 * 48 * 48);
  for (const x of s.attachedAfter) a[x] = 1;
  const ext = core.latticeExtents(a, dims);
  if (ext.largestExtent < 19 || ext.largestExtent > 23) continue;
  console.log(`snapshot tick ${s.tick} (state after that update): attached ${s.attachedCount}, lattice extents i ${ext.iExtent} j ${ext.jExtent} z ${ext.zExtent}, largest ${ext.largestExtent}, aspectRatio ${core.aspectRatio(a, dims).toFixed(6)}`);
}
// The first update after which the largest lattice extent reaches 21, from the events' attached lists is not
// recorded; the snapshots above are taken at every change of (layers, central radius).
console.log(`events: ${ev.length}`);
