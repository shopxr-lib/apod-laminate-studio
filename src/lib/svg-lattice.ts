// Browser-safe: finds display SVGs that are one motif repeated on a regular grid (`<use>` copies), so a preview can
// rasterise a single grid cell and tile it instead of rasterising every copy. Anything else returns null and is
// rasterised whole, so the rendered result never changes.

export type Box = { x: number; y: number; width: number; height: number };
export type Lattice = {
  href: string;
  cols: number;
  rows: number;
  /** One grid cell in viewBox units. */
  cell: { width: number; height: number };
  defs: Element[];
  backgrounds: Element[];
};

const TOLERANCE = 0.05;
const near = (a: number, b: number, tolerance = TOLERANCE) => Math.abs(a - b) <= tolerance;
const num = (el: Element, name: string) => Number(el.getAttribute(name) ?? 0);
const plainGroup = (el: Element) =>
  [...el.attributes].every((a) => a.name === "id" || a.name === "class");

function translation(use: Element): [number, number] | null {
  const extra = [...use.attributes].filter(
    (a) =>
      !["href", "xlink:href", "transform", "x", "y"].includes(a.name) &&
      !a.name.startsWith("xmlns") &&
      !a.name.endsWith(":href"),
  );
  if (extra.length) return null;
  const transform = use.getAttribute("transform")?.trim();
  let tx = 0;
  let ty = 0;
  if (transform) {
    const m = transform.match(/^translate\(\s*([-\d.e]+)(?:[\s,]+([-\d.e]+))?\s*\)$/i);
    if (!m) return null;
    tx = Number(m[1]);
    ty = Number(m[2] ?? 0);
  }
  return [tx + num(use, "x"), ty + num(use, "y")];
}

/** Looks for a full grid of one motif covering the `width` × `height` tile. */
export function findLattice(root: Element, width: number, height: number): Lattice | null {
  const defs: Element[] = [];
  const backgrounds: Element[] = [];
  const offsets: [number, number][] = [];
  let href: string | null = null;
  let seenUse = false;

  const walk = (el: Element): boolean => {
    for (const child of [...el.children]) {
      const tag = child.localName;
      if (el === root && (tag === "defs" || tag === "style")) {
        defs.push(child);
        continue;
      }
      if (tag === "title" || tag === "desc" || tag === "metadata") continue;
      if (tag === "rect") {
        // Only a full-tile background before the copies keeps the same paint order.
        if (
          seenUse ||
          child.hasAttribute("transform") ||
          !near(num(child, "x"), 0) ||
          !near(num(child, "y"), 0)
        )
          return false;
        if (num(child, "width") < width - TOLERANCE || num(child, "height") < height - TOLERANCE)
          return false;
        backgrounds.push(child);
        continue;
      }
      if (tag === "g") {
        if (!plainGroup(child) || !walk(child)) return false;
        continue;
      }
      if (tag === "use") {
        const target =
          child.getAttribute("href") ??
          child.getAttribute("xlink:href") ??
          child.getAttributeNS("http://www.w3.org/1999/xlink", "href");
        const offset = translation(child);
        if (!target?.startsWith("#") || !offset || (href && href !== target)) return false;
        href = target;
        seenUse = true;
        offsets.push(offset);
        continue;
      }
      return false;
    }
    return true;
  };

  if (!walk(root) || !href || offsets.length < 2) return null;
  const unique = (values: number[]) =>
    values.sort((a, b) => a - b).filter((v, i, all) => i === 0 || !near(v, all[i - 1]!));
  const xs = unique(offsets.map((o) => o[0]));
  const ys = unique(offsets.map((o) => o[1]));
  const cols = xs.length;
  const rows = ys.length;
  if (cols * rows !== offsets.length || cols * rows < 2) return null;
  const cell = { width: width / cols, height: height / rows };
  // Rounded translations accumulate a little error across the grid, so allow a hair more at the far edge.
  if (!xs.every((x, i) => near(x, i * cell.width, TOLERANCE * (i + 1)))) return null;
  if (!ys.every((y, i) => near(y, i * cell.height, TOLERANCE * (i + 1)))) return null;
  const covered = new Set(
    offsets.map(([x, y]) => `${Math.round(x / cell.width)},${Math.round(y / cell.height)}`),
  );
  if (covered.size !== offsets.length) return null;
  return { href, cols, rows, cell, defs, backgrounds };
}

/**
 * True when the motif's drawn bounds stay inside one grid cell, so tiling one cell reproduces the grid. Overshoot
 * from rounded coordinates (up to 0.05% of the cell, far below a pixel) is allowed; real overlaps are not.
 */
export function motifFitsCell(bounds: Box, cell: { width: number; height: number }) {
  const tx = Math.max(TOLERANCE, cell.width * 0.0005);
  const ty = Math.max(TOLERANCE, cell.height * 0.0005);
  return (
    bounds.x >= -tx &&
    bounds.y >= -ty &&
    bounds.x + bounds.width <= cell.width + tx &&
    bounds.y + bounds.height <= cell.height + ty
  );
}

/** A standalone SVG of one grid cell: the same definitions and backgrounds, with a single copy of the motif. */
export function cellSvg(lattice: Lattice, serialize: (el: Element) => string) {
  const { width, height } = lattice.cell;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">` +
    lattice.defs.map(serialize).join("") +
    lattice.backgrounds.map(serialize).join("") +
    `<use href="${lattice.href}" xlink:href="${lattice.href}"/></svg>`
  );
}

/** Strokes and filters paint outside getBBox() bounds, so drawings that use them are never cut into cells. */
export function paintsOutsideBounds(svg: string) {
  return (
    /stroke(?:-width)?\s*[:=]\s*["']?(?!none\b|0\b|["';])/i.test(svg) ||
    /<filter[\s>]|filter\s*[:=]\s*["']?url\(/i.test(svg)
  );
}
