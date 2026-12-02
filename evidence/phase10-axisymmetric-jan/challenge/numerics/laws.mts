// Challenge (numerics), scratch: core's M1 laws at -5 C at a few surface values (fractions), and g at
// a few tilts, to read what the composite c = g + (1 - g) alphaHK_facet(s) is on each facing.
import { pathToFileURL } from "node:url";
const J: any = await import(pathToFileURL("C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/jan-protocol/probe/janlib.mts").href);
const laws = J.axi.topTerraceLaws({ kind: "top-terrace", set: "M1" }, -5);
for (const s of [0.0005, 0.0008, 0.001, 0.0015]) {
  console.log(`s ${(s * 100).toFixed(2)}%: basal alphaHK ${J.axi.facetCoefficient(laws.basal, s).toFixed(4)}, prism alphaHK ${J.axi.facetCoefficient(laws.prism, s).toFixed(4)}`);
}
for (const t of [0.0037, 0.01, 0.019, 0.05, 0.08, 0.2]) {
  console.log(`t ${t}: g basal ${J.gOfTilt(t, J.A_BASAL_M).toFixed(4)}, prism ${J.gOfTilt(t, J.A_PRISM_M).toFixed(4)}`);
}
