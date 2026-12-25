// Yemek salonundaki masalar: [x, z, dönüş, tabak x'leri, tabak z'si]
const four = [-.33, .33], eight = [-1.02, -.34, .34, 1.02];
export const TABLES = [[-26, -4.2, Math.PI / 2, eight, .3]];
for (const x of [-37.4, -33.4, -29.4, -22.6, -18.6, -14.6]) for (const z of [-5.3, -1.6]) if (!(x > -15 && z < -2)) TABLES.push([x, z, 0, four, .27]);
// Sandalyeler: {x, z, yaw} (yaw masaya bakar)
export const SEATS = TABLES.flatMap(([x, z, ry, xs, pz]) => xs.flatMap(i => [-1, 1].map(j => {
  const d = j * (pz === .3 ? .7 : .64), c = Math.cos(ry), s = Math.sin(ry);
  return { x: x + c * i + s * d, z: z - s * i + c * d, yaw: ry + (j > 0 ? Math.PI : 0) };
})));
