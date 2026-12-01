// Exact geometry of the ring-shaped finite volumes (WP4 V1-V3 protocol, item 2, "Geometry,
// exact"). A cell between radii r0 < r1 with height dz is a ring of volume pi (r1^2 - r0^2) dz;
// its radial faces are cylinders of area 2 pi r dz and its axial faces annuli of area
// pi (r1^2 - r0^2). SI units. Pure functions: no Node APIs.

/** Volume of the ring between radii `rInner` and `rOuter` and of height `height`, m^3. */
export function ringVolume(rInner: number, rOuter: number, height: number): number {
  return Math.PI * (rOuter * rOuter - rInner * rInner) * height;
}

/** Area of the cylindrical face at radius `radius` over height `height`, m^2. Zero on the axis. */
export function radialFaceArea(radius: number, height: number): number {
  return 2 * Math.PI * radius * height;
}

/** Area of the annular face between radii `rInner` and `rOuter`, m^2. */
export function axialFaceArea(rInner: number, rOuter: number): number {
  return Math.PI * (rOuter * rOuter - rInner * rInner);
}
