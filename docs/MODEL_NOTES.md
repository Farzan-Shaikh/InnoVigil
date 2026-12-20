# Supplied CCTV camera model and the WebGL stage: inspection and treatment

Phase 2 (navy, gold and white), revised in the final review round (20 December 2026). Owner: 3D/Motion. Code: `src/three/**`, `src/lib/device.js`, `scripts/render-camera-fallback.mjs`, `scripts/camera-fallback/`.

Changes in the final review round: new finishes with shader-level satin, edge, dome and status-light patches; an edge light and a separate studio reflection for the lens; poses in `src/three/cameraPoses.js`, placed by the shared rig `src/three/cameraRig.js` with view-angle compensation; a still-to-live hand-over followed by one entrance turn; per-slot 3:2 and square stills (`src/three/cameraStills.js`); three orbs on desktop and two on phones, dimmer and at the edges; the lens reflection is built after the intro (see "Performance").

## Source file

| Item                  | Value                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Original              | `references/innovigil-camera (3).glb` (never modified)                                                                                                                    |
| Served copy           | `public/models/innovigil-camera.glb` (byte-identical, SHA-256 `BB7A4615…7373003`)                                                                                         |
| Format                | glTF 2.0 binary, 58,304 bytes, exported by Khronos glTF Blender I/O v4.5.48                                                                                               |
| Geometry              | One node (`Cube`, non-uniform scale `[0.3688, 1, 1]`), one mesh, 5 primitives, 788 vertices, 670 triangles                                                                |
| Texture               | One embedded 1024 × 1024 PNG (lens: black disc with a white catch-light), referenced as base colour and metallic-roughness on `Material.005`                              |
| Licence / attribution | **Unknown.** The file has no `asset.copyright` or `extras`. Source, licence and attribution must be confirmed before publication (checklist item `camera-model-licence`). |

The GLB and its geometry are unchanged (Phase 2 and the final review round). Everything below is applied at runtime.

## Orientation and bounds

- Bounding box (world, after the node scale): 8.60 × 5.01 × 3.23 units, centre (3.93, 1.44, 0). Bounding-sphere radius 5.23.
- The lens faces **+X**. The wall plate and mounting arm sit at −X; the sun hood is on +Y.
- At runtime the model is centred on its bounding-sphere centre and scaled to radius 1 (`prepareCameraModel` in `src/three/cameraModel.js`). The same function returns the model's unique vertex positions, which the framing uses.
- Orientation of the rig: `rotation.set(roll, yaw, pitch, 'YZX')`. Roll turns about the lens axis, pitch tilts the lens up (+) or down (−), yaw turns about the vertical axis.

## Material finishes (runtime only)

`src/three/cameraModel.js` exports `CAMERA_FINISHES` and the constant **`CAMERA_FINISH = 'corporate'`**. Set it to `'graphite'` to restore the Phase 1 look; the stills follow the same constant (re-run `npm run render:fallback`). Colours come from `materials` in `src/design/tokens.js`.

| GLB material   | Part                 | `corporate` (default, final review round)                                                                                                                                                                                                                          | `graphite` (Phase 1)                                        |
| -------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `Material.001` | Sun hood, wall plate | Lacquered deep blue `materials.cameraHousing` `#163a6b`: metalness 0.42, roughness 0.34, clearcoat 0.85 (roughness 0.16), envMapIntensity 1.45; satin 0.18 and the cool edge                                                                                       | Gunmetal `#41454b`, metalness 0.55, roughness 0.4           |
| `Material.002` | Camera body, arm     | Satin titanium `materials.cameraBody` `#aab3bf`: metalness 0.85, roughness 0.33, clearcoat 0.15 (roughness 0.3), envMapIntensity 1.4; satin 0.48                                                                                                                   | Titanium `#a9adb2`, metalness 0.62, roughness 0.36          |
| `Material.004` | Lens bezel           | Optical black `materials.cameraBezel` `#0a0f18`: metalness 0.78, roughness 0.32, clearcoat 0.45 (roughness 0.14), envMapIntensity 1                                                                                                                                | Dark chrome `#0d0e10`, metalness 1, roughness 0.16          |
| `Material.005` | Lens glass           | Dark glass: the embedded texture as colour only (`maps: 'colour'`, the catch-light dot at 35 %), roughness 0.05, clearcoat 1 (roughness 0.04), IOR 1.6, envMapIntensity 2.2, dome 0.62, its own studio reflection (see "Lighting"); anisotropic filtering up to 8× | Original texture, roughness 0.08, envMapIntensity 1.8       |
| `Material.003` | Status LED           | Champagne `materials.cameraStatus` `#e5c77d`, emission 1.15 ± 0.14 (slow pulse once live), only in the centre of a dark bronze cap (`materials.cameraStatusBody` `#3b2d12`); not tone-mapped. No red anywhere                                                      | Champagne, emissive 1.2 ± 0.45 (the Phase 1 red is retired) |

The hood stays moderately metallic on purpose: the model is flat-faced low poly, and a fully metallic flat face mirrors one direction of the dark studio and reads as flat black. Its diffuse share picks up the key light on every facet, and the clearcoat carries the studio highlights and the environment's gold strip. The body can be more metallic (0.85) because the satin patch spreads its reflection across each face.

### Shader patches (no geometry change)

Each patch hooks `onBeforeCompile` of one material and has its own program cache key (`iv-camera-satin-v1`, `iv-camera-dome-v1`, `iv-camera-core-v1`).

| Patch                             | Parts                | Effect                                                                                                                                                                                                                                     |
| --------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Satin (`addSatin`)                | Hood 0.18, body 0.48 | The shading normal leans toward the normal of the ellipsoid that encloses the part, so each flat face carries a soft gradient, as brushed metal with eased edges does, instead of one flat tone                                            |
| Edge (`addSatin`, `housing.edge`) | Hood                 | A narrow cool Fresnel term (`materials.cameraEdge` `#8fb4e6`, strength 0.6, power 4) on faces seen at a grazing angle, so the deep blue hood separates from the navy page                                                                  |
| Dome (`addDome`)                  | Lens glass           | The flat lens disc is shaded as shallow domed glass: the normal tilts outward toward the rim, so the studio reflection forms a small highlight that travels across the glass as the camera turns (a flat disc reflects one direction only) |
| Core (`addCore`, `status.core`)   | Status LED           | Emission only in the centre of the cap (fading from 0.12 to 0.52 of the disc radius): a small champagne point in a dark bronze ring instead of a flat beige disc                                                                           |

The dome and core patches measure their disc when the model loads (`discOf`: centre, axis and radius in the model's own space, so the node's non-uniform scale does not make the disc elliptical).

## Lighting

- Procedural studio environment (`src/three/StudioEnvironment.jsx`): Drei `<Environment>` with `<Lightformer>`s rendered once to a cube map, no HDR download. A deep navy room (`#040a15`), an overhead softbox, a warm-white key strip, a cool fill strip, a broad dim **royal-blue floor bounce** (Phase 1: industrial red) and a **thin warm strip** (`colors.gold300`) that gives controlled gold glints in clearcoats.
- Lights that travel with the camera (`CAMERA_LIGHTS` in `cameraModel.js`, placed by `placeLights` in `cameraRig.js`, offsets in multiples of the model scale, shared with the still renderer):

  | Light | Colour                                | Placement            | Notes                                                                                                              |
  | ----- | ------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
  | key   | warm white `#fff0dc`                  | upper left, in front | directional, 3.1                                                                                                   |
  | edge  | cool `materials.cameraEdge` `#8fb4e6` | above and behind     | directional, 2.2 (final review round): lights the hood's top and back edges, which the visitor sees almost edge-on |
  | rim   | royal blue `colors.blue500`           | below and behind     | point, (1.1 + 10 × the anchor's `light`) × scale², range 1.3 × scale, decay 2                                      |
  | kick  | champagne `colors.gold300`            | upper right, behind  | point, faint: 0.55 × scale², range 2.1 × scale, decay 2                                                            |

  The short ranges keep the point lights on the camera. At the Phase 1 range (3.2 × scale) the rim light reached the orbs behind the camera and left a glowing blue dot on their clearcoat; the floor bounce is broad and dim for the same reason.

- **Lens studio** (`LENS_STUDIO` in `cameraModel.js`, final review round). The lens glass reflects its own small studio, as product photography lights a lens separately: a dim navy gradient room, one soft warm window card and a thin cool strip, placed so that at the hero poses the window sits on the upper glass and slides across it during the entrance turn. `createLensEnvironment` renders it once into a 256 px PMREM; `attachLensEnvironment` attaches it after the startup sequence (see "Performance").
- Stage-wide: ambient 0.12 and a white directional light, ACES filmic tone mapping, exposure 1.05. These values and the stage camera (field of view 30°, at z = 20) live in `STAGE` in `src/three/frame.js`, shared by the stage and the still renderer.

## Framing (anchor options)

Pages place objects with `useStageAnchor(id, ref, options)` (`src/three/anchors.js`); `CameraSlot` passes its `options` through.

| Option                                                             | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fit: 'bounds'` (default)                                          | Rotates the model's vertices to the resting pose (`yaw`, `pitch`, `roll`, plus the view compensation below), the extremes of the motion envelope (3 × 3 poses, ± 0.24 rad yaw and ± 0.09 rad pitch: the sweep and the pointer lean on every device), the hand-over pose (`entrance`) and the bob, projects them through the stage camera (perspective included) and scales the projected box to fill the slot. The box, not the pivot, is centred. Implementation: `src/three/framing.js` (unit tests in `framing.test.js`), called by `frameAnchor` in `src/three/cameraRig.js`. |
| `fit: 'sphere'`                                                    | Phase 1 behaviour: the bounding sphere fills the slot. Smaller, independent of pose.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `fill` (default 0.92)                                              | Multiplier on the fit. `1` = the fitted shape touches the slot box.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `offsetX`, `offsetY`                                               | Shift as a fraction of the slot width / height for an intentional asymmetric composition. `offsetY > 0` moves down, as in CSS.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `yaw`, `pitch`, `roll`                                             | Resting pose (radians) as seen by the visitor; the rig adds the view compensation. Default yaw −2.05, pitch −0.12.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `entrance: { yaw, pitch }`                                         | Offset of the hand-over pose from the resting pose (final review round). The still shows rest + `entrance`; the live camera turns from there into the resting pose. The fit contains this pose, so the turn stays inside the slot.                                                                                                                                                                                                                                                                                                                                                |
| `track` (default true)                                             | Desktop only (fine pointer, 768 px and wider): lean toward the mouse, soft-limited to ± 0.24 rad yaw and ± 0.09 rad pitch.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `light` (0..1)                                                     | Strength of the blue rim light at this anchor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `scroll` (default true), `scrollYaw` (0.28), `scrollPitch` (−0.14) | Touch devices: extra turn as the anchor scrolls up, eased in and reversible; each value is clamped to ±0.35 rad. Off with reduced motion.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `mobile: { … }`                                                    | Any of the above, merged in below 768 px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

**View compensation (final review round).** A slot to the right of the optical axis is seen from its left, so in Phase 2 the same yaw read differently at 1366 and 1920 px. `viewYaw(x, distance)` in `cameraRig.js` returns −atan2(x, distance) for the slot's world x, and the rig adds it to the world yaw: a pose reads the same anywhere on screen and at every viewport width. Poses in this file and in `cameraPoses.js` are as seen.

What the fit does not include: the scroll turn on touch (by then the slot is mostly off screen). The horizontal position of the slot is part of the perspective correction; vertically the slot is treated as on-axis so the scale does not change while the page scrolls.

**Composition study (development builds only).** In `npm run dev`, set

```js
window.__ivCameraOverride = {
  yaw: -2.75,
  pitch: -0.12,
  roll: 0,
  fill: 1.02,
  offsetX: 0.08,
  offsetY: 0,
};
```

in the console; it replaces the resting pose of the first camera anchor in view (after the `mobile` merge) and updates live. It also accepts `entrance: { yaw, pitch }`. `window.__ivHoldHandover = true` keeps the camera at the hand-over pose, for still-versus-live comparisons. `delete window.__ivCameraOverride` restores the anchor's own options. The code sits behind `import.meta.env.DEV` and is removed from production builds (checked on the final build: no `__iv` string occurs in `dist/assets`).

**Current poses** (`src/three/cameraPoses.js`, final review round). Changing a pose, fill, offset or entrance needs `npm run render:fallback`.

| Slot                                      | Options                                                                                                | Slot box (layout: `HomeHero.jsx`, `HomeStatement.jsx`)                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Home hero, 768 px and wider               | `yaw: -2.36, pitch: -0.14, fill: 1, offsetX: 0.02, light: 0.2, entrance: { yaw: 0.3, pitch: 0.06 }`    | 3:2. From 1024 px the right half of the 12-column shell, vertically centred beside the headline group on the left; the lens faces the headline |
| Home hero, phone (`mobile`, below 768 px) | `yaw: -2.5, pitch: -0.2, fill: 0.95, offsetX: 0.025, offsetY: 0, entrance: { yaw: 0.28, pitch: 0.05 }` | 3:2, full shell width above the headline, at most 34 % of the viewport height. Phone landscape: beside the headline, on the right              |
| Home statement (desktop only)             | `yaw: -1.05, pitch: -0.08, fill: 0.88, light: 0.85`                                                    | Square, the left four columns of the statement section                                                                                         |

Phase 2 used a square hero slot and `fill: 1.08` on desktop, so the projected box overflowed the slot by 8 %.

## Motion

Constants: `MOTION` in `src/three/cameraRig.js`; sequence: `src/three/CCTVCamera.jsx`. Every amplitude is small on purpose: the camera rests, looks around slowly and leans toward a fine pointer; it never spins. Values are from the final review round, with Phase 2 values in brackets where they changed.

- **Appearance** (first load, after the intro, after a route change):
  1. _Hand-over._ The live model is drawn behind the slot's still at the still's exact pose and framing (rest + `entrance`, no motion). After 3 frames on screen it sets `cameraModel: 'drawn'` in the app store, and `CameraSlot` fades the still out over 450 ms (`STILL_FADE_MS`).
  2. _Hold._ The pose is held for the fade plus 0.12 s.
  3. _Turn._ One eased turn of 1.8 s from the hand-over pose into the resting pose (`entranceEase`: starts and ends at rest, fastest at about 37 % of the duration, no overshoot). The lens studio's window slides across the glass.
  4. _Live._ The idle motion and the pointer lean fade in over 2 s.

  On a route change the camera shrinks away and resets, so the next slot keeps its still until the model has been drawn there.

- **Desktop (fine pointer):** a slow sweep (yaw ± 0.17 rad, pitch ± 0.035 rad, period about 26 s) [yaw ± 0.22 rad], a float of 1.8 % of the model scale and a roll wobble of 0.012 rad. From 768 px wide, while the pointer has moved within the last 4 s, the camera leans toward it, soft-limited (tanh) to ± 0.24 rad yaw and ± 0.09 rad pitch [clamped at ± 0.62 and ± 0.32 rad]. On the home page it travels from the hero slot to the statement slot as the statement section reaches the viewport centre; anchors more than 1.7 viewport heights apart cut instead of flying across the page.
- **Touch (phones and tablets, `(pointer: coarse)`):** no pointer tracking (touch and pen events never steer it), no device-orientation tracking. A smaller, slower sweep (yaw ± 0.13 rad, pitch ± 0.03 rad, period about 31 s) [yaw ± 0.16 rad], the float, and the scroll turn described above.
- **Reduced motion:** no entrance turn, sweep, float, pointer lean or scroll turn. The camera rests at the still's pose (the hand-over pose), so nothing moves when the still fades; frames render on demand.
- The stage keeps R3F's clock continuous across frame-loop changes (R3F restarts it at 0 on every change), so sweeps, orb floats and the emblem entrance resume instead of jumping.

## Rendering resolution and quality (Phase 2 mobile blur fix)

### Cause

Measured with `.research/3d/dpr-probe.mjs` (copy of the lead's `.research/phase2/dpr-probe.mjs`, plus a buffer-width time series and the context's `antialias` attribute), `?intro=0&webgl=force`, emulated phones on SwiftShader:

1. **Quality and resolution were one decision.** `deviceTier()` returned `'low'` for iOS Safari (it reports 4 logical cores and no `deviceMemory`) and for Android with `deviceMemory ≤ 4`. `'low'` capped the pixel ratio at **1.15** and turned **antialiasing off**; `'mid'` (any small touch screen) capped it at 1.4. Every iPhone was drawn at 1.15 px per CSS px.
2. **The performance monitor lowered it further, and for the wrong reasons.** Drei's `<PerformanceMonitor>` counted frames per wall-clock second and stepped the ratio down by 0.25 per decline (floor 0.85). The stage drops frames on purpose: about 15 fps while a frosted section fills the screen, on-demand frames with reduced motion, none behind opaque sections. Those read as a slow GPU, so on a real phone scrolling through light sections pushed the buffer below 1. In the probe the first decline arrived after 4.8 s: 448 → 350 px on the iPhone profile.
3. **Result:** a 390 CSS px canvas drawn from a 350 px buffer, without MSAA, upscaled 3.3× by the compositor on a 3× screen. Stair-stepped edges, then blurred.
4. Contributing: environment map at 128 px below the high tier (softer reflections); sphere framing left the model small in its slot.

Checked and not a cause: the canvas CSS size equals the viewport width (390 / 412 px), there is no CSS transform or filter on the canvas or its container, phones with WebGL show the live scene (the still fades out once the model draws), the lens texture already used trilinear mipmaps (anisotropy was 1, now up to 8).

### Before and after

| Profile                                | DPR   | Canvas CSS width | Before: buffer (start → after decline) | Before: px per CSS px | After: buffer (start → SwiftShader decline) | After: px per CSS px | Antialias before → after |
| -------------------------------------- | ----- | ---------------- | -------------------------------------- | --------------------- | ------------------------------------------- | -------------------- | ------------------------ |
| iPhone-like (4 cores, no deviceMemory) | 3     | 390              | 448 → 350 at 4.8 s                     | 0.90                  | 975 → 877 at 6.1 s                          | 2.25                 | off → on                 |
| Android-mid (8 cores, 4 GB)            | 2.625 | 412              | 473 → 370 at 4.8 s                     | 0.90                  | 1030 (no step in 8 s)                       | 2.50                 | off → on                 |
| Android-high (8 cores, 8 GB)           | 3.5   | 412              | 576 → 473 at 6.6 s                     | 1.15                  | 1030 (no step in 8 s)                       | 2.50                 | on → on                  |

After = the final run (crops in the folder below). SwiftShader renders a 2.5× phone buffer slowly, so the governor may take one 0.25 step (an earlier run stepped all three profiles to 2.25 after 6–8 s); the floor of 2 cannot be crossed. A hardware GPU that holds 45 fps stays at 2.5. Crops at device resolution (full slot and a 1:1 detail from its centre): `docs/screenshots/phase-2/mobile-camera/{before,after}-{iphone-like,android-mid,android-high}.png` and `…-detail.png`; raw numbers in `before.json` and `after.json` in the same folder; the regenerated still on navy: `fallback-still-1600-on-navy.png`.

### Strategy

- `deviceTier()` (`src/lib/device.js`) now decides **quality only**: orb subdivision (28 / 18 / 12), environment map (**256** except `'low'`: phones get 256 too), and antialiasing (`wantsAntialias`: on everywhere except low-tier devices already at ≥ 2 px per CSS px). `'low'` is data-saver, ≤ 2 cores, ≤ 2 GB or a software rasteriser; phones and ≤ 4-core / ≤ 4 GB devices are `'mid'`.
- `resolutionPolicy()` decides the **drawing-buffer ratio**:

  | Device                    | Target        | Floor (ordinary declines stop here) | Emergency (sustained < 22 fps at the floor, hardware GPU only) |
  | ------------------------- | ------------- | ----------------------------------- | -------------------------------------------------------------- |
  | Phone / tablet, DPR ≥ 2.5 | min(DPR, 2.5) | 2                                   | 1.5                                                            |
  | Phone / tablet, DPR < 2.5 | DPR           | 75 % of the target (≥ 1)            | min(floor, 1.5)                                                |
  | Low-tier phone            | min(DPR, 2)   | as above                            | as above                                                       |
  | Desktop                   | min(DPR, 2)   | 1                                   | 1                                                              |

  Native 3× is not forced: 2.5× on a 390 × 844 phone is 2.06 MP against 2.96 MP at 3×, and the difference is not visible at viewing distance with MSAA.

- `src/three/adaptiveDpr.js` replaces `<PerformanceMonitor>`. It is fed only frames rendered in the continuous (`live`) loop, ignores gaps over 250 ms and a 1.5 s warm-up, reads fps once per second, steps down 0.25 after two windows below 45 fps, steps up after four windows at ≥ 57 fps (at most three direction changes), and takes the emergency step once, only on hardware. On a software rasteriser (tests) the emergency value equals the floor. Unit tests: `adaptiveDpr.test.js`, `src/lib/device.test.js`.
- Diagnostics on the stage element: `data-dpr`, `data-dpr-target`, `data-dpr-floor`, `data-tier`, `data-loop`. `tests/e2e/webgl.spec.js` checks ≥ 2 px per CSS px on an emulated 3× iPhone profile.

## Orbs

Dark metallic navy (`materials.orbBase` `#0c1e3a`, metalness 0.88), gold glints only from the environment's warm strip in the clearcoat, and a faint cool Fresnel rim (`materials.orbRim` `#5b86bf`). Visible, never bright or glowing.

Final review round: the orbs are dimmer, so they stay ambient depth at the edges and never compete with type or the camera. Clearcoat 0.4 [0.6], clearcoat roughness 0.26 [0.2], roughness 0.42–0.52 [0.36–0.46], environment intensity 0.9 [1.3], rim × 0.14 [× 0.2] (Phase 2 values in brackets; set in `src/three/Orbs.jsx`, defaults in `orbMaterial.js`). Desktop draws up to **three** orbs and phones **two** [five and three]. Every orb renders in the transparent pass so presets can fade it.

Sections choose a layout with `data-orbs="<preset>"` (the `Section` component's `orbs` prop). The preset of the section at the viewport centre applies. Coordinates are documented in `src/three/orbPresets.js`. Every preset keeps orbs clear of the header band (y + 2.8 s ≤ 0.8, deformation included) or mostly beyond a side edge, and keeps them at the edges: nothing sits behind the hero's headline, actions or camera. `src/three/orbPresets.test.js` checks the orb counts, the header band and the hero's clear zones on desktop and phones.

| Preset      | Intended use                                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero`      | Home hero: two orbs low in the corners (desktop), one at the bottom-right corner (phones); nothing behind the headline, the actions or the camera |
| `statement` | Dark editorial section or interior page hero: orbs at the side edges                                                                              |
| `split`     | Dark two-column section: one orb past the right edge, one low on the left                                                                         |
| `light`     | Frosted off-white, photo-heavy section: one soft shape at the right edge, read through the blur                                                   |
| `quiet`     | Dark section with dense text: orbs at the edges (also the fallback name)                                                                          |
| `finale`    | Closing call to action and the 404: orbs at the edges, the centred heading stays clear                                                            |
| `interior`  | Interior pages: two small orbs at the edges                                                                                                       |
| `off`       | No orbs: they drift outward and fade                                                                                                              |

A preset may list fewer orbs than are drawn; the others drift outward past the nearest side edge and fade.

**Idle stage.** When the preset is `off`, the orbs have faded, and no camera or emblem anchor is on or near the screen (the emblem's startup anchor counts while the intro asks for it), the frame loop stops (`data-loop="idle"`, R3F `frameloop: 'never'`) after a 1.2 s grace period. Scrolling, resizing, route changes and a 700 ms check wake it as soon as a preset needs orbs or an anchor comes near. Behind an opaque section it is `paused`; with a frosted section filling the screen it renders at ~15 fps.

## Fallback stills

Final review round: one set of stills per camera slot, listed in `src/three/cameraStills.js`, each rendered at its slot's framing and the hand-over pose, so the still and the live model's first frames are the same picture. `npm run render:fallback` (`scripts/render-camera-fallback.mjs`) does this for every variant:

1. **Measure.** It opens the app on a private Vite server at the variant's reference viewport (`?webgl=off`) and reads the slot box and the anchor options the slot registers.
2. **Render.** `scripts/camera-fallback/` draws the model at the hand-over pose (rest + `entrance`) through the stage's camera for that viewport, cropped to the slot box (`setViewOffset`), with the live finish, lights, lens studio and environment, at 2× the largest output size with MSAA.
3. **Write.** It reads the drawing buffer directly (not a compositor screenshot) and downscales it with Lanczos to each output width (WebP, quality 86).

| Files (`public/images/`)                                                      | Size                                   | Used for                                                                                                       |
| ----------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `camera-fallback-hero-900.webp`, `camera-fallback-hero-1800.webp`             | 900 × 600 (21 KB), 1800 × 1200 (44 KB) | Home hero from 768 px; rendered for 1536 × 776                                                                 |
| `camera-fallback-hero-phone-600.webp`, `camera-fallback-hero-phone-1200.webp` | 600 × 400 (15 KB), 1200 × 800 (30 KB)  | Home hero below 768 px (`<source media="(max-width: 767px)">`, the `mobile` options); rendered for 390 × 844   |
| `camera-fallback-statement-600.webp`, `camera-fallback-statement-1200.webp`   | 600 × 600 (14 KB), 1200 × 1200 (29 KB) | Home statement (desktop); rendered for 1536 × 776 with the slot at the viewport centre, where the camera rests |

The hero still loads eagerly with high fetch priority; the statement still loads lazily. The earlier square stills (`camera-fallback.webp`, `-600`, `-800` and `-1600`) are deleted: nothing referenced them any more.

**Hand-over check.** `CameraSlot` keeps the still until the live model has been drawn in place (`cameraModel: 'drawn'`), then fades it out; the still returns at once if the live model goes away. With the hand-over pose held (`__ivHoldHandover`, dev server), the still and the live model were captured separately and compared. At 1536 × 776 the mean absolute difference was 0.67 of 255 levels, and 0.18 % of pixels differed by more than 40 levels. At 390 × 844 the figures were 0.63 and 0.2 %. The diff images show differences only along the silhouette, the lens ring and the catch-light, where the still (rendered at 2× and downscaled) and the live frame antialias differently. The bounding boxes agree except at the left end of the hood, where faint edge pixels make the live capture's box 10 px wider at 1536 × 776 (7 px at 390 × 844). Captures: `docs/screenshots/final-review/3d/handover/`; tool: `.research/final-review/handover.mjs` (local scratch folder, git-ignored).

The still shows whenever the live model is not on screen: no WebGL, a software renderer, a context loss, a failed GLB download, and while the live model loads (it then cross-fades to the 3D camera).

## Performance

- **Lens studio PMREM.** It is a second PMREM, 256 px. On SwiftShader, the software renderer the tests use, building it costs about 1.5–2 s of main-thread time; in production such devices get the static stage. A 128 px version was measured no faster, so the cost is setup, not resolution. The PMREM is built once the startup sequence has handed over (`intro === 'done'`, a layout effect in `CCTVCamera.jsx`), before the camera's first visible frame. The camera is hidden until then, so the intro never waits on it. Its cost on a hardware GPU was not measured in this round.
- **Measurements.** Interleaved A/B runs, `?intro=1&webgl=force`, SwiftShader, desktop 1440 × 900 (`.research/final-review/startup-ab.mjs`), intro hand-over time as medians. "HEAD" is the committed build.

  | Build                                               | HEAD    | Final review round |
  | --------------------------------------------------- | ------- | ------------------ |
  | Lens PMREM built when the camera mounts             | 2774 ms | 4293 ms            |
  | Diagnostic of the row above: lens studio removed    |         | 2740 ms            |
  | Diagnostic of the first row: shader patches removed |         | 3993 ms            |
  | Lens PMREM deferred to the end of the intro, run 1  | 5439 ms | 4958 ms            |
  | Lens PMREM deferred to the end of the intro, run 2  | 4127 ms | 3792 ms            |
  | Final build, run 3 (4 interleaved pairs)            | 5357 ms | 3903 ms            |

  The lens PMREM was the cost; the shader patches were not. Both builds are bimodal on SwiftShader (about 2.7 s or about 5 s per load), so compare medians of interleaved runs, never single loads. Run 3, per load: HEAD 5797, 5350, 2775 and 5364 ms; final 2749, 2789, 5048 and 5017 ms. `npm run test:perf` on the final build: hand-over 4708 ms (median of 2711, 4840 and 4708 ms; HEAD 4871 ms on the same machine and day).

- The shader patches add one program variant per patched material, compiled once with the stage.

## Loading

The stage loads the GLB with three.js `GLTFLoader` from an effect (`src/three/loadCameraModel.js`), not through React Suspense, so a failed download sets `cameraModel: 'failed'` in the app store without raising a renderer error. The orbs and the 3D emblem keep running.

## Representation

The model is illustrative. It is not presented as a product manufactured, sold or installed by InnoVigil. Since the final round the site carries no footer note about it (client brief); the still’s alt text is “CCTV security camera”.

## Final round (December 2026)

Measured with Google Chrome on this laptop's integrated AMD Radeon GPU (ANGLE Direct3D 11), plus SwiftShader in the Playwright specs. Phones were emulated in Chromium; no physical phone was used.

- **Visibility on route changes** (`CCTVCamera.jsx`, `anchors.js`, `lib/store.js`). The camera is drawn only while its anchor's `route` is the current route, the startup has handed over and the transition panel is not fully covering the page (`transition: 'hold'`). There is no exit animation. When the anchors go, a synchronous listener hides the camera and redraws the canvas before the next paint, whatever the frame-loop mode. Per-frame logs (`.research/final-round/nav-frames.mjs`, `tests/e2e/webgl.spec.js`) show 0 frames with the camera drawn on another route via the header, the mobile menu and Back. It returns on Home.
- **Desktop tracking** (`cameraRig.js`: `MOTION.spring`, `springStep`). A critically damped spring toward the pointer replaced the double damping. Time to 90 % of a pointer step went from 0.9–1.1 s to 0.13–0.25 s. Range: yaw −0.20…0.42 rad, pitch ±0.19 rad. Tracking eases off 3.5 s after the last mouse move.
- **Touch drag** (`cameraInput.js`, `CameraSlot.jsx`). Pointer events on the camera slot only, with `touch-action: pan-y pinch-zoom`. The axis is decided after 6 px: a horizontal drag turns the camera (0.66 rad for a drag of 42 % of the slot width); a vertical swipe scrolls the page and does not turn it (298 px scrolled, yaw 0). After release the camera keeps turning briefly (friction 0.28 s), holds, and eases back 2.2 s later. Drag range: yaw −0.32…0.72 rad.
- **Phone hero placement.** The slot is `w-[min(82vw,46.5svh)]`, flush right. The camera's centre sits at 58.4–58.8 % of the width at 320–480 px, and the whole interaction envelope stays inside the viewport at the phone, tablet and landscape sizes checked. The stills were re-rendered (`npm run render:fallback`). Still-to-live difference at the held pose: mean 0.49/255 (390 × 844) and 0.61/255 (1536 × 776).
- **Start-up cost** (`warmup.js`, `Stage.jsx`, `Emblem3D.jsx`, `Orbs.jsx`). Shader programs are linked in the background (`compileAsync`, `KHR_parallel_shader_compile`) and objects are drawn only once they are linked:
  - The PMREM filters are prepared once per renderer (`stagePMREM`).
  - The camera's lights are in the scene from the first frame, so the GLB arriving no longer recompiles the orbs and the crest.
  - The anisotropy query runs at canvas creation.
  - The orb sphere is built directly (`orbGeometry.js`): about 5 ms instead of about 90 ms.
  - The WebGL capability probe runs in a worker.

  Result: main-thread WebGL stalls over 6 ms during the startup fell from 2229 ms to 6 ms in total. In interleaved A/B runs against the previous build (`.research/final-round/loader/`), the longest frame gap fell from 986 ms to 167 ms and long-animation-frame time from 2528 ms to 603 ms (used browser profile, 1440 × 900, medians of 4).

- **Ambient frame rate** (`stageSignals.js`: `wakeStage`). The stage draws every display frame during input, scrolling, route changes, entrances and orb layout changes. Otherwise it drops to about 30 fps, where only slow drift moves. On the 144 Hz test screen this cut the idle main-thread time from 130–185 ms per second to 53–86 ms per second.
