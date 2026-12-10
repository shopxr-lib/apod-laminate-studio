// Room photo geometry (pixels in the source photo) and physical door size.
export const ROOM_SIZE = { w: 1076, h: 1920 };
export const DOOR_BOX = { x: 463, y: 422, w: 383, h: 941 };
// Visible window of the photo: zoomed onto the door so less floor and ceiling show.
export const ROOM_VIEW = { x: 150, y: 300, w: 926, h: 1300 };
export const DOOR_MM = { width: 850, height: 2100 };
export const PANEL_MM = { width: 1200, height: 2400 };

/** viewBox width/height covering the physical door on a pattern tile mapped to the 1200×2400 mm panel. */
export function doorViewBox(tileWidth: number, tileHeight: number) {
  return { width: tileWidth * DOOR_MM.width / PANEL_MM.width, height: tileHeight * DOOR_MM.height / PANEL_MM.height };
}
