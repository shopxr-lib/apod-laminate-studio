import { describe, expect, it } from "vitest";
import { cellSvg, findLattice, motifFitsCell, paintsOutsideBounds } from "@/lib/svg-lattice";

const W = 300;
const H = 200;
const motif = `<defs><g id="m"><path d="M10 10h20v20z" fill="var(--area-1, #111111)"/></g></defs>`;
const grid = (
  uses: string[],
  before = `<rect width="${W}" height="${H}" fill="var(--area-0, #ffffff)"/>`,
  after = "",
) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}">${motif}${before}<g><g>${uses.join("")}</g></g>${after}</svg>`;
const cells = (
  cols: number,
  rows: number,
  attr = (x: number, y: number) => (x || y ? ` transform="translate(${x} ${y})"` : ""),
) => {
  const out: string[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out.push(
        `<use href="#m"${attr(+(c * (W / cols)).toFixed(2), +(r * (H / rows)).toFixed(2))}/>`,
      );
  return out;
};
const root = (svg: string) => new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;

describe("repeated motif grid", () => {
  it("finds a full grid of one motif nested in plain groups, with a background", () => {
    const lattice = findLattice(root(grid(cells(3, 4))), W, H);
    expect(lattice).not.toBeNull();
    expect(lattice!.href).toBe("#m");
    expect([lattice!.cols, lattice!.rows]).toEqual([3, 4]);
    expect(lattice!.cell).toEqual({ width: 100, height: 50 });
    expect(lattice!.backgrounds).toHaveLength(1);
  });
  it("accepts xlink:href, comma translations and rounded offsets", () => {
    const uses = cells(6, 12, (x, y) => ` transform="translate(${x},${y})"`).map((u) =>
      u.replace(' href="#m"', ' xlink:href="#m"'),
    );
    const lattice = findLattice(root(grid(uses)), W, H);
    expect([lattice?.cols, lattice?.rows]).toEqual([6, 12]);
  });
  it("rejects a grid with a missing copy", () => {
    expect(findLattice(root(grid(cells(3, 4).slice(1))), W, H)).toBeNull();
  });
  it("rejects copies that are scaled or styled", () => {
    const scaled = cells(3, 4);
    scaled[5] = '<use href="#m" transform="translate(200 50) scale(2)"/>';
    expect(findLattice(root(grid(scaled)), W, H)).toBeNull();
    const styled = cells(3, 4);
    styled[5] = '<use href="#m" transform="translate(200 50)" opacity="0.5"/>';
    expect(findLattice(root(grid(styled)), W, H)).toBeNull();
  });
  it("rejects two different motifs", () => {
    const mixed = cells(3, 4);
    mixed[0] = '<use href="#other"/>';
    expect(findLattice(root(grid(mixed)), W, H)).toBeNull();
  });
  it("rejects anything drawn over the copies or partial backgrounds", () => {
    expect(
      findLattice(root(grid(cells(3, 4), "", `<rect width="${W}" height="${H}"/>`)), W, H),
    ).toBeNull();
    expect(findLattice(root(grid(cells(3, 4), `<rect width="10" height="10"/>`)), W, H)).toBeNull();
    expect(findLattice(root(grid(cells(3, 4), `<path d="M0 0h1v1z"/>`)), W, H)).toBeNull();
  });
  it("rejects grids that do not cover the tile evenly", () => {
    const uneven = cells(3, 4).map((u) => u.replace("translate(200 ", "translate(190 "));
    expect(findLattice(root(grid(uneven)), W, H)).toBeNull();
  });
  it("rejects groups that transform or clip their contents", () => {
    const svg = grid(cells(3, 4)).replace("<g><g>", '<g transform="scale(2)"><g>');
    expect(findLattice(root(svg), W, H)).toBeNull();
  });
});

describe("cell drawing", () => {
  it("only uses a cell when the motif stays inside it", () => {
    expect(
      motifFitsCell(
        { x: 0, y: 0, width: 345.82, height: 340.17 },
        { width: 345.827, height: 340.1575 },
      ),
    ).toBe(true);
    expect(motifFitsCell({ x: -5, y: 0, width: 100, height: 50 }, { width: 100, height: 50 })).toBe(
      false,
    );
    expect(motifFitsCell({ x: 0, y: 0, width: 120, height: 50 }, { width: 100, height: 50 })).toBe(
      false,
    );
  });
  it("allows sub-pixel overshoot from rounded coordinates, but not real overlaps", () => {
    // APOD-014: rounded coordinates overshoot a 494.04-unit cell by 0.07 units (0.02 mm)
    expect(
      motifFitsCell(
        { x: 0, y: 0, width: 494.11, height: 485.94 },
        { width: 494.04, height: 485.94 },
      ),
    ).toBe(true);
    // APOD-006: the motif really overlaps its neighbours
    expect(
      motifFitsCell(
        { x: -26.5, y: -14.36, width: 395.28, height: 1003.59 },
        { width: 345.83, height: 971.88 },
      ),
    ).toBe(false);
  });
  it("keeps definitions, colour variables and the background, with one copy of the motif", () => {
    const lattice = findLattice(root(grid(cells(3, 4))), W, H)!;
    const svg = cellSvg(lattice, (el) => new XMLSerializer().serializeToString(el));
    expect(svg).toContain('viewBox="0 0 100 50"');
    expect(svg).toContain("var(--area-0, #ffffff)");
    expect(svg).toContain("var(--area-1, #111111)");
    expect(svg.match(/<use /g)).toHaveLength(1);
  });
  it("never cuts drawings with strokes or filters into cells", () => {
    expect(paintsOutsideBounds('<path stroke="#000"/>')).toBe(true);
    expect(paintsOutsideBounds("<style>.a{stroke-width:2}</style>")).toBe(true);
    expect(paintsOutsideBounds('<filter id="f"/>')).toBe(true);
    expect(paintsOutsideBounds('<path stroke="none" fill="#000"/>')).toBe(false);
    expect(paintsOutsideBounds(grid(cells(3, 4)))).toBe(false);
  });
});
