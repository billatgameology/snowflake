// SCRATCH: hexagonal prism versus matched cylinder, diffusion-limited (capacitance) and
// kinetics-limited (area) factors (not evidence).
// Westbrook et al. (arXiv physics/0610038v3) Eq.(3): C_hex = 0.58 (1 + 0.95 A^0.75) a, a the hexagon's
// circumradius (half the corner-to-corner span), A = L / (2a), L the full length along c.
// Smythe (1962) via the same paper, Eq.(4): C_cyl = 0.637 (1 + 0.868 A^0.76) a_cyl, A = L / (2 a_cyl).
// Both from research/westbrook-2008.md (fits: hexagon about 1%, cylinder 0.2% for A in 0..8).
const s3 = Math.sqrt(3);
function cHex(a: number, L: number): number {
  const A = L / (2 * a);
  return 0.58 * (1 + 0.95 * A ** 0.75) * a;
}
function cCyl(r: number, L: number): number {
  const A = L / (2 * r);
  return 0.637 * (1 + 0.868 * A ** 0.76) * r;
}
// Hexagonal prism with circumradius a = 1 and half-length c = q a (q = c / a_c).
console.log("q = c/a_c | c/a_p | eqarea: C_hex/C_cyl  area_hex/area_cyl | apothem rule (equal volume, c_cyl/R_cyl = c/a_p): C_hex/C_cyl  area_hex/area_cyl");
for (const q of [0.5, 0.67, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.5]) {
  const a = 1;
  const c = q * a;
  const L = 2 * c;
  const ap = (s3 / 2) * a;
  const hexArea = ((3 * s3) / 2) * a * a; // cross-section
  const vol = hexArea * L;
  const surfHex = 2 * hexArea + 6 * a * L; // 6 sides of width a (edge = circumradius)
  // Equal-area rule: R = R_eq, same length.
  const rEq = Math.sqrt(hexArea / Math.PI);
  const surfEq = 2 * Math.PI * rEq * rEq + 2 * Math.PI * rEq * L;
  // Apothem rule: c_cyl / R_cyl = c / a_p, equal volume.
  const k = c / ap;
  const R = Math.cbrt(vol / (2 * Math.PI * k));
  const cc = k * R;
  const surfAp = 2 * Math.PI * R * R + 2 * Math.PI * R * 2 * cc;
  console.log(
    `${q.toFixed(2).padStart(5)} | ${(c / ap).toFixed(3)} | ${(cHex(a, L) / cCyl(rEq, L)).toFixed(4)}  ${(surfHex / surfEq).toFixed(4)} | ` +
      `${(cHex(a, L) / cCyl(R, 2 * cc)).toFixed(4)}  ${(surfHex / surfAp).toFixed(4)}`,
  );
}
// Brackets from the paper's statement that the prism lies between inscribed and circumscribed cylinders.
console.log("Check: at A = 1 (q = 1): C_hex/a", cHex(1, 2).toFixed(4), "inscribed cylinder", cCyl(s3 / 2, 2).toFixed(4), "circumscribed", cCyl(1, 2).toFixed(4));
