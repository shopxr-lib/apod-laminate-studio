# Room preview: pattern on a door

## What you'll see
- A new toggle above the big preview: **Production panel** | **Room view**.
- Room view shows your photo with the current pattern and colours on the door. Other surfaces stay as they are: frame, handle, hinges, chair, lamp and floor.
- The pattern is drawn at true physical scale. The door leaf is treated as a standard **850 × 2100 mm** door cut from the 1200 × 2400 mm panel, so the motif size matches the real product. It does not stretch to fill the door.
- The door's own soft shading stays over the pattern, so it still looks lit by the room.
- Colour changes, palettes, shuffle and CMYK edits update the room view live, the same way they update the panel.
- The sample selection box and its little preview stay with the production panel. In room view, the small sample preview stays visible next to the room.
- A note under the photo: "Visualisation only. Door shown at 850 × 2100 mm."

## Technical details
- Upload the photo as a hosted asset and use it as the room background image.
- Measured door leaf in the 1076 × 1920 photo: about x 463–846, y 422–1363 (383 × 941 px). That ratio is about 0.41, which matches 850 × 2100 mm. Store these numbers as fractions in one constant so they scale with the image.
- New `RoomPreview` component: a wrapper with the image's aspect ratio, plus a box placed at the door fractions. Inside the box, `Artwork` gets a new `door` scale. Its viewBox covers 850 × 2100 mm of the tiled pattern (the same mm-to-viewBox mapping as `actual`), with `preserveAspectRatio="none"`. Because the door box and the mm area have the same proportions, nothing distorts.
- Shading: lay a cropped copy of the door area over the pattern with `mix-blend-mode: multiply`, so light falloff and groove lines show through. The handle and lock are small cut-out overlays from the same photo, placed above the pattern.
- Studio state gains `view: 'panel' | 'room'`. Pointer selection runs only in panel view. Nothing changes in the sample request or the CMYK logic.
- Add a unit test for the door-to-viewBox mm mapping: 850 × 2100 mm on the standard viewBox.
- Check in a real browser: room view shows the door at the right position, it follows colour changes, the mobile layout has no overflow, and panel view is unchanged.
