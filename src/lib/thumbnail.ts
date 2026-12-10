// Browser-only: rasterises a display SVG (default colours, tiled) into a JPEG data URL.
export const THUMB_W = 960;
export const THUMB_H = 720;

export async function makeThumbnail(svg: string): Promise<string> {
  const vb = svg.match(/viewBox="([^"]+)"/)?.[1]?.split(/[\s,]+/).map(Number) ?? [0, 0, 1200, 2400];
  const w = vb[2] || 1200; const h = vb[3] || 2400;
  // Same framing as collection cards: a 1200 mm wide window, cover-cropped.
  const tw = w; const th = h / 2;
  const scale = Math.max(THUMB_W / tw, THUMB_H / th);
  const plain = svg.replace(/var\(--area-\d+,\s*([^)]+)\)/g, '$1');
  const tile = plain.replace(/<svg\s[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${vb.join(' ')}" preserveAspectRatio="none">`);
  const blob = new Blob([tile.includes('xmlns=') ? tile : tile.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')], { type: 'image/svg+xml' });
  const src = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('The drawing could not be turned into a picture.')); img.src = src; });
    const canvas = document.createElement('canvas'); canvas.width = THUMB_W; canvas.height = THUMB_H;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, THUMB_W, THUMB_H);
    const dw = tw * scale; const dh = h * scale;
    const ox = (THUMB_W - dw) / 2; const oy = (THUMB_H - th * scale) / 2;
    ctx.drawImage(img, ox, oy, dw, dh);
    return canvas.toDataURL('image/jpeg', 0.75);
  } finally { URL.revokeObjectURL(src); }
}
