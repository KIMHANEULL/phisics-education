# Content, style references and review

Lessons from the animated videos made so far. Add new ones at the bottom with a date.

## Asking first

- 2026-11-14: Don't assume every video should be a fun story. Some videos are stories and some are explainers. Ask for length, topic and style unless they were already given (defaults: 30 seconds, the Storybook look). Don't add requirements nobody asked for.
- 2026-11-14: Also ask whether to plan the video together first or get straight to work. Planning means a beat list plus a design sheet (main characters and key objects for a story, key elements for an explainer) that gets approved before the video is made.

## Using a style reference

When the request names a style or style guide, or gives an example (a reference video, an image, a motion graphic or an earlier video), limit what you take from it to two things:

- Borrow only the **look and motion**: palette, lighting, materials and surface (toon bands, clay, ink lines, grain), camera movement, pacing feel, transition types.
- Don't copy the reference's structure, shot order, specific elements, subject matter or tone. In earlier videos, copying a reference's star charts, engraved plates, specimen labels and blueprint inserts into a story was rejected (2026-11-03) because they had nothing to do with the video. Put elements like diagrams and labels in only when this video's own topic needs them, which is more likely in an explainer.
- A style guide must be pure style organized by category (color, line and shape, surface, type, motion, transitions, composition). Test each line against an unrelated topic such as "how coffee is roasted"; anything that fails is content, so cut it.
- The default style is Storybook ([default-style.md](default-style.md)). Use another one only when the request names or shows it.

## Does it make sense? (review checklist)

Run this on the 1-fps contact sheets of every finished cut, then fix and re-render. Common problems caught in review: long, weird arms and shots that didn't follow.

- Each shot follows from the one before: same things in the same places, same screen direction, the action continues across the cut.
- No disembodied close-up hands. Show the character doing the action in a medium shot.
- Arms are short and tapered, with a cuff and a mitten hand. No noodle arms; no limbs bending the wrong way.
- Characters actually reach what they use: hand on the handle, mouth on the ball, feet on the ground (no floating or sinking).
- Every pickup and hand-off happens on screen.
- Characters never overlap or pass through each other; nothing clips through walls, trees or props.
- Faces read: eyes visible in the shots that matter.
- Explainers: each step is visible and in the right order, labels sit next to what they name and are readable, nothing on screen is factually wrong.
- Titles and labels are readable against what's behind them.
- Sound lands on its action: steps match feet, the thud matches the landing.

## Smooth, film-like motion (2026-12-17)

- Feedback: "broken crystal pieces look low-res, and the motion isn't smooth like a film." Never scale a small picture up for a close moment. Cut pieces out of the big picture itself (Voronoi cells with UVs into it) and keep every texture at or below 1:1 on screen (limit zoom and how close pieces come to the lens).
- Cut-out characters from part pictures: planes on joints, feet planted by construction (foot target fixed in the world, leg aimed and stretched to it), secondary parts driven by a damped spring of the body's acceleration, anticipation and squash on jumps, blink and breathing. Measure foot slip.
- Motion blur from averaged sub-frames (kit `VIDEO.mb`, 180 degree shutter), sub-frames never cross a cut. Handheld and hit shakes from sines only. Hard cuts over whips and irises; one short flash at most.
- Bleed colour into fully transparent pixels of cut-out pictures (tools/bleed.py) so filtered edges don't get dark fringes; don't premultiply and then let the shader convert colour space.

## Second review of the smooth-motion pass (2026-12-17)

- Measure foot slip on the rendered video against the floor (track the shoe and the floor texture next to it), not inside the rig. A leg that is one rigid picture rotates its shoe about the sole, so the shoe slides 2-5 px a frame even when the sole point is fixed. Bend the leg inside the one picture instead: tube along a curve from hip to ankle (the knee), shoe below the ankle line rigid and flat while it is down.
- Gait reads as natural when the hips sink through the stance and rise on the push-off as one smooth cosine per step, the body rides the hips a little late, and the arms swing a little behind the legs.
- Anything that switches (faces, blinks, sprite-sheet frames, the cut from a sheet to a rig) must be decided at the video frame's time (VIDEO.frameT), never per motion-blur sub-frame, or the frame shows two images at half strength. Never cross-fade a sheet into a rig: cut on the frame where the sheet would turn.
- Use more sub-frames (16-32) only where things move more than about 8 px a frame (VIDEO.mbAt). A fast shake with 8 sub-frames shows as stepped copies.
- A zero normal in a shader gives NaN, and the bloom spreads one NaN pixel into a big white ball that washes everything out. Guard normalize() and clamp the output.
- Crystal pieces keep their colour when the glints and edge light take the piece's own colour (not white), the front face uses the uncracked picture, the cut faces have their own material (body colour + a sliding refraction band), and grading is done on the layers before the bloom, not as a filter over the finished frame. Measure saturation inside a mask of the pieces (render them alone on black).
- Pipe frames to ffmpeg as PNG, not JPEG: JPEG blocks show in soft, dark, blurred backgrounds. crf 16 with aq-mode=3.
