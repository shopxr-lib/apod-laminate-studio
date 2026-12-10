import room from '@/assets/room-door.jpg.asset.json';
import type { Pattern } from '@/lib/apod';
import { Artwork } from './artwork';
import { DOOR_BOX, ROOM_SIZE, ROOM_VIEW } from '@/lib/room';

const pct = (v: number, t: number) => `${(v / t) * 100}%`;
// Handle + lock cut-out region in photo pixels.
const HANDLE = { x: 476, y: 924, w: 96, h: 70 };

export function RoomPreview({ pattern, colors }: { pattern: Pattern; colors: string[] }) {
  const view = ROOM_VIEW;
  // Show the photo cropped to `view` rather than whole, so the door reads larger.
  const crop = (b: { x: number; y: number; w: number; h: number }) => ({
    backgroundImage: `url(${room.url})`,
    backgroundSize: `${(ROOM_SIZE.w / b.w) * 100}% ${(ROOM_SIZE.h / b.h) * 100}%`,
    backgroundPosition: `${(b.x / (ROOM_SIZE.w - b.w)) * 100}% ${(b.y / (ROOM_SIZE.h - b.h)) * 100}%`,
  });
  // Overlay boxes are photo coordinates, measured against the visible window.
  const place = (b: { x: number; y: number; w: number; h: number }) => ({
    left: pct(b.x - view.x, view.w),
    top: pct(b.y - view.y, view.h),
    width: pct(b.w, view.w),
    height: pct(b.h, view.h),
  });
  return (
    <div className="room-preview">
      <div className="room-frame" style={{ aspectRatio: `${view.w}/${view.h}` }}>
        <div className="room-photo" role="img" aria-label="Interior with door showing the customised pattern" style={crop(view)} />
        <div className="room-door" style={place(DOOR_BOX)}>
          <Artwork pattern={pattern} colors={colors} scale="door" />
          <div className="room-shade" style={crop(DOOR_BOX)} />
        </div>
        <div className="room-handle" style={{ ...place(HANDLE), ...crop(HANDLE) }} />
      </div>
      <p className="preview-note">Visualisation only · Door shown at 850 × 2100 mm</p>
    </div>
  );
}
