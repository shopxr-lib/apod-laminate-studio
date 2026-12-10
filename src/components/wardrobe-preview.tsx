import room from '@/assets/wardrobe-room.jpg.asset.json';
import type { Pattern } from '@/lib/apod';
import { WARDROBE_BOX, WARDROBE_HANDLES, WARDROBE_SIZE, WARDROBE_STRETCH, WARDROBE_VIEW, wardrobeFrame } from '@/lib/wardrobe';
import { Artwork } from './artwork';

export function WardrobePreview({ pattern, colors }: { pattern: Pattern; colors: string[] }) {
  const view = wardrobeFrame(WARDROBE_VIEW);
  const photo = { w: WARDROBE_SIZE.w * WARDROBE_STRETCH, h: WARDROBE_SIZE.h };
  const crop = (b: { x: number; y: number; w: number; h: number }) => ({
    backgroundImage: `url(${room.url})`,
    backgroundSize: `${photo.w / b.w * 100}% ${photo.h / b.h * 100}%`,
    backgroundPosition: `${b.x / (photo.w - b.w) * 100}% ${b.y / (photo.h - b.h) * 100}%`,
  });
  const place = (b: { x: number; y: number; w: number; h: number }) => ({
    left: `${(b.x - view.x) / view.w * 100}%`,
    top: `${(b.y - view.y) / view.h * 100}%`,
    width: `${b.w / view.w * 100}%`,
    height: `${b.h / view.h * 100}%`,
  });
  const box = wardrobeFrame(WARDROBE_BOX);
  return <div className="room-preview wardrobe-preview">
    <div className="room-frame" style={{ aspectRatio: `${view.w}/${view.h}` }}>
      <div className="room-photo" role="img" aria-label="Bedroom with wardrobe doors showing the customised pattern" style={crop(view)} />
      <div className="room-door" style={place(box)}>
        <Artwork pattern={pattern} colors={colors} scale="wardrobe" />
        <div className="room-shade" style={crop(box)} />
      </div>
      {WARDROBE_HANDLES.map((handle, i) => {
        const h = wardrobeFrame(handle);
        return <div key={i} className="room-handle" style={{ ...place(h), ...crop(h) }} />;
      })}
    </div>
    <p className="preview-note">Visualisation only · Wardrobe assumed at 1500 × 2100 mm</p>
  </div>;
}
