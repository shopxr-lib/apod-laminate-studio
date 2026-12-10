import { describe, expect, it } from 'vitest';
import { doorViewBox, DOOR_BOX, ROOM_SIZE, ROOM_VIEW } from '@/lib/room';

describe('room door mapping', () => {
  it('maps an 850 × 2100 mm door onto the standard panel viewBox', () => {
    const v = doorViewBox(3458.27, 6803.15);
    expect(v.width).toBeCloseTo(3458.27 * 850 / 1200, 3);
    expect(v.height).toBeCloseTo(6803.15 * 2100 / 2400, 3);
  });
  it('door box in the photo matches the 850:2100 proportion', () => {
    expect(DOOR_BOX.w / DOOR_BOX.h).toBeCloseTo(850 / 2100, 2);
  });
});

describe('door view framing', () => {
  const bottom = ROOM_VIEW.y + ROOM_VIEW.h;
  const doorBottom = DOOR_BOX.y + DOOR_BOX.h;
  it('keeps the whole door and its handle inside the visible window', () => {
    expect(ROOM_VIEW.x).toBeGreaterThanOrEqual(0);
    expect(ROOM_VIEW.y).toBeGreaterThanOrEqual(0);
    expect(ROOM_VIEW.x + ROOM_VIEW.w).toBeLessThanOrEqual(ROOM_SIZE.w);
    expect(ROOM_VIEW.y + ROOM_VIEW.h).toBeLessThanOrEqual(ROOM_SIZE.h);
    expect(DOOR_BOX.x).toBeGreaterThan(ROOM_VIEW.x);
    expect(DOOR_BOX.y).toBeGreaterThan(ROOM_VIEW.y);
    expect(DOOR_BOX.x + DOOR_BOX.w).toBeLessThan(ROOM_VIEW.x + ROOM_VIEW.w);
    expect(doorBottom).toBeLessThan(bottom);
  });
  it('shows the door larger than the full photo did, with less floor and ceiling', () => {
    expect(DOOR_BOX.h / ROOM_VIEW.h).toBeGreaterThan(DOOR_BOX.h / ROOM_SIZE.h);
    // door fills most of the frame height
    expect(DOOR_BOX.h / ROOM_VIEW.h).toBeGreaterThan(0.7);
    // wall/ceiling above the door and floor below it stay minor bands
    expect((DOOR_BOX.y - ROOM_VIEW.y) / ROOM_VIEW.h).toBeLessThan(0.12);
    expect((bottom - doorBottom) / ROOM_VIEW.h).toBeLessThan(0.25);
  });
});
