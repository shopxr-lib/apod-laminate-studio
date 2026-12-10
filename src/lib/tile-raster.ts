// Browser-only: rasterises a recoloured display SVG tile once per colour set and shares the bitmap
// across every preview on the page, so view switches, sample moves and zoom only repaint a bitmap.
// Drawings built from one motif repeated on a grid are rasterised as a single grid cell, which the previews tile.
import { resolutionCap, tileSize } from "./artwork-view";
import {
  cellSvg,
  findLattice,
  motifFitsCell,
  paintsOutsideBounds,
  type Lattice,
} from "./svg-lattice";

/** `period` is the repeating size of the bitmap in viewBox units: the whole tile, or one grid cell. */
export type Tile = {
  canvas: HTMLCanvasElement;
  resolution: number;
  period: { width: number; height: number };
};
type Plan = { source: string; period: { width: number; height: number } };
type Subscriber = { resolution: number; onReady: (tile: Tile) => void };
type Entry = {
  plan: Plan;
  colors: string[];
  image: Promise<HTMLImageElement> | null;
  url: string | null;
  tile: Tile | null;
  subscribers: Set<Subscriber>;
  scheduled: boolean;
};

const entries = new Map<string, Entry>();
// Recently released colour sets stay ready for a moment, so flipping between palettes or views is instant.
const idle: string[] = [];
const IDLE_KEEP = 2;

const svgIds = new Map<string, number>();
function svgId(svg: string) {
  let id = svgIds.get(svg);
  if (id === undefined) {
    id = svgIds.size + 1;
    svgIds.set(svg, id);
  }
  return id;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Drawn bounds of one motif copy, measured off-screen in the page. */
function motifBounds(lattice: Lattice) {
  const host = document.createElementNS(SVG_NS, "svg");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    "position:absolute;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;visibility:hidden;pointer-events:none";
  for (const d of lattice.defs) host.appendChild(document.importNode(d, true));
  const use = document.createElementNS(SVG_NS, "use");
  use.setAttribute("href", lattice.href);
  host.appendChild(use);
  document.body.appendChild(host);
  try {
    const b = use.getBBox();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  } finally {
    host.remove();
  }
}

const plans = new Map<number, Plan>();
function planFor(svg: string): Plan {
  const id = svgId(svg);
  const cached = plans.get(id);
  if (cached) return cached;
  const { width, height } = tileSize(svg);
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? `0 0 ${width} ${height}`;
  let plan: Plan = {
    source: svg.replace(
      /<svg\s[^>]*>/,
      `<svg xmlns="${SVG_NS}" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="${viewBox}" preserveAspectRatio="none">`,
    ),
    period: { width, height },
  };
  const [x, y] = viewBox.split(/[\s,]+/).map(Number);
  if (!x && !y && !paintsOutsideBounds(svg)) {
    try {
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      const lattice = doc.querySelector("parsererror")
        ? null
        : findLattice(doc.documentElement, width, height);
      if (lattice && motifFitsCell(motifBounds(lattice), lattice.cell)) {
        const serializer = new XMLSerializer();
        plan = {
          source: cellSvg(lattice, (el) => serializer.serializeToString(el)),
          period: lattice.cell,
        };
      }
    } catch {
      // Keep rasterising the whole drawing.
    }
  }
  plans.set(id, plan);
  return plan;
}

function loadImage(entry: Entry) {
  if (!entry.image) {
    const svg = entry.plan.source.replace(
      /var\(--area-(\d+),\s*([^)]+)\)/g,
      (_, i, fallback) => entry.colors[Number(i)] || fallback,
    );
    entry.url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    img.src = entry.url;
    entry.image = img.decode().then(() => img);
  }
  return entry.image;
}

function dispose(key: string) {
  const entry = entries.get(key);
  if (!entry) return;
  entries.delete(key);
  // The bitmap itself is left to garbage collection: a preview may still be showing it until its new colours are ready.
  if (entry.url) URL.revokeObjectURL(entry.url);
}

/** The resolution to rasterise at: the sharpest any preview asks for, within the canvas budget. */
function wanted(entry: Entry) {
  let resolution = 0;
  for (const s of entry.subscribers) resolution = Math.max(resolution, s.resolution);
  return Math.min(resolution, resolutionCap(entry.plan.period));
}

async function render(key: string, entry: Entry) {
  entry.scheduled = false;
  const resolution = wanted(entry);
  if (!resolution || (entry.tile && entry.tile.resolution >= resolution)) return;
  let img: HTMLImageElement;
  try {
    img = await loadImage(entry);
  } catch {
    return;
  }
  // The colours may have moved on, or a sharper bitmap been made, while the drawing decoded.
  if (
    entries.get(key) !== entry ||
    !entry.subscribers.size ||
    (entry.tile && entry.tile.resolution >= wanted(entry))
  )
    return;
  const target = wanted(entry);
  const { width, height } = entry.plan.period;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * target));
  canvas.height = Math.max(1, Math.round(height * target));
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  entry.tile = { canvas, resolution: target, period: entry.plan.period };
  for (const s of entry.subscribers) s.onReady(entry.tile);
}

/**
 * Asks for the tile in these colours at `resolution` pixels per viewBox unit. `onReady` gets the best bitmap
 * available straight away (if any) and again whenever a sharper one is made. Returns the release function.
 */
export function requestTile(
  svg: string,
  colors: string[],
  resolution: number,
  onReady: (tile: Tile) => void,
) {
  const key = `${svgId(svg)}|${colors.join(",")}`;
  let entry = entries.get(key);
  if (!entry) {
    entry = {
      plan: planFor(svg),
      colors,
      image: null,
      url: null,
      tile: null,
      subscribers: new Set(),
      scheduled: false,
    };
    entries.set(key, entry);
  }
  const i = idle.indexOf(key);
  if (i >= 0) idle.splice(i, 1);
  const subscriber: Subscriber = { resolution, onReady };
  entry.subscribers.add(subscriber);
  if (entry.tile) onReady(entry.tile);
  if ((!entry.tile || entry.tile.resolution < wanted(entry)) && !entry.scheduled) {
    // Wait a tick so every preview mounted in the same render asks first, then rasterise once at the sharpest size needed.
    entry.scheduled = true;
    const current = entry;
    setTimeout(() => {
      void render(key, current);
    }, 0);
  }
  return () => {
    const current = entries.get(key);
    if (!current) return;
    current.subscribers.delete(subscriber);
    if (current.subscribers.size) return;
    idle.push(key);
    while (idle.length > IDLE_KEEP) dispose(idle.shift()!);
  };
}
