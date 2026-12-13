# Supplied CCTV camera model and the WebGL stage: inspection and treatment

Phase 2 (navy, gold and white). Owner: 3D/Motion. Code: `src/three/**`, `src/lib/device.js`.

## Source file

| Item                  | Value                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Original              | `references/innovigil-camera (3).glb` (never modified)                                                                                                                    |
| Served copy           | `public/models/innovigil-camera.glb` (byte-identical, SHA-256 `BB7A4615…7373003`)                                                                                         |
| Format                | glTF 2.0 binary, 58,304 bytes, exported by Khronos glTF Blender I/O v4.5.48                                                                                               |
| Geometry              | One node (`Cube`, non-uniform scale `[0.3688, 1, 1]`), one mesh, 5 primitives, 788 vertices, 670 triangles                                                                |
| Texture               | One embedded 1024 × 1024 PNG (lens: black disc with a white catch-light), referenced as base colour and metallic-roughness on `Material.005`                              |
| Licence / attribution | **Unknown.** The file has no `asset.copyright` or `extras`. Source, licence and attribution must be confirmed before publication (checklist item `camera-model-licence`). |

The GLB and its geometry are unchanged in Phase 2. Everything below is applied at runtime.

## Orientation and bounds

- Bounding box (world, after the node scale): 8.60 × 5.01 × 3.23 units, centre (3.93, 1.44, 0). Bounding-sphere radius 5.23.
- The lens faces **+X**. The wall plate and mounting arm sit at −X; the sun hood is on +Y.
- At runtime the model is centred on its bounding-sphere centre and scaled to radius 1 (`prepareCameraModel` in `src/three/cameraModel.js`). The same function returns the model's unique vertex positions, which the framing uses.
- Orientation of the rig: `rotation.set(roll, yaw, pitch, 'YZX')`. Roll turns about the lens axis, pitch tilts the lens up (+) or down (−), yaw turns about the vertical axis.

## Material finishes (runtime only)

`src/three/cameraModel.js` exports `CAMERA_FINISHES` and the constant **`CAMERA_FINISH = 'corporate'`**. Set it to `'graphite'` to restore the Phase 1 look; the fallback still follows the same constant (re-run `npm run render:fallback`). Colours come from `materials` in `src/design/tokens.js`.

| GLB material   | Part                 | `corporate` (default)                                                                                                     | `graphite` (Phase 1)                                        |
| -------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `Material.001` | Sun hood, wall plate | Deep metallic blue `materials.cameraHousing` `#163a6b`, metalness 0.5, roughness 0.3, clearcoat 1 (roughness 0.1)         | Gunmetal `#41454b`, metalness 0.55, roughness 0.4           |
| `Material.002` | Camera body, arm     | Brushed titanium `materials.cameraBody` `#b9c0ca`, metalness 0.66, roughness 0.32, clearcoat 0.3                          | Titanium `#a9adb2`, metalness 0.62, roughness 0.36          |
| `Material.004` | Lens bezel           | Optical black `materials.cameraBezel` `#0a0f18`, metalness 0.85, roughness 0.26                                           | Dark chrome `#0d0e10`, metalness 1, roughness 0.16          |
| `Material.005` | Lens glass           | Original texture, dark glass: roughness 0.05, envMapIntensity 1.5, anisotropic filtering up to 8×                         | Original texture, roughness 0.08, envMapIntensity 1.8       |
| `Material.003` | Status LED           | Champagne `materials.cameraStatus` `#e5c77d` emissive 0.42 ± 0.12 over a dark gold body, not tone-mapped. No red anywhere | Champagne, emissive 1.2 ± 0.45 (the Phase 1 red is retired) |

Metalness stays moderate on purpose: the model is flat-faced low poly, and a fully metallic face mirrors one direction of the dark studio and reads as flat black. The clearcoat carries the studio highlights and the environment's gold strip.

## Lighting

- Procedural studio environment (`src/three/StudioEnvironment.jsx`): Drei `<Environment>` with `<Lightformer>`s rendered once to a cube map, no HDR download. A deep navy room (`#040a15`), an overhead softbox, a warm-white key strip, a cool fill strip, a broad dim **royal-blue floor bounce** (Phase 1: industrial red) and a **thin warm strip** (`colors.gold300`) that gives controlled gold glints in clearcoats.
- Lights that travel with the camera (`CAMERA_LIGHTS` in `cameraModel.js`, offsets in multiples of the model scale, shared with the fallback renderer):

  | Light | Colour                      | Placement            | Notes                                                                         |
  | ----- | --------------------------- | -------------------- | ----------------------------------------------------------------------------- |
  | key   | warm white `#fff0dc`        | upper left, in front | directional, 3.1                                                              |
  | rim   | royal blue `colors.blue500` | below and behind     | point, (1.1 + 10 × the anchor's `light`) × scale², range 1.3 × scale, decay 2 |
  | kick  | champagne `colors.gold300`  | upper right, behind  | point, faint: 0.8 × scale², range 2.1 × scale, decay 2                        |

  The short ranges keep the point lights on the camera. At the Phase 1 range (3.2 × scale) the rim light reached the orbs behind the camera and left a glowing blue dot on their clearcoat; the floor bounce is broad and dim for the same reason.

- ACES filmic tone mapping, exposure 1.05.

## Framing (anchor options)

Pages place objects with `useStageAnchor(id, ref, options)` (`src/three/anchors.js`); `CameraSlot` passes its `options` through.

| Option                                                             | Meaning                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fit: 'bounds'` (default)                                          | Rotates the model's vertices to the resting pose (`yaw`, `pitch`, `roll`) plus the extremes of the idle sweep (3 × 3 poses) and the bob, projects them through the stage camera (perspective included) and scales the projected box to fill the slot. The box, not the pivot, is centred. Implementation: `src/three/framing.js` (unit tests in `framing.test.js`). |
| `fit: 'sphere'`                                                    | Phase 1 behaviour: the bounding sphere fills the slot. Smaller, independent of pose.                                                                                                                                                                                                                                                                                |
| `fill` (default 0.92)                                              | Multiplier on the fit. `1` = the fitted shape touches the slot box.                                                                                                                                                                                                                                                                                                 |
| `offsetX`, `offsetY`                                               | Shift as a fraction of the slot width / height for an intentional asymmetric composition. `offsetY > 0` moves down, as in CSS.                                                                                                                                                                                                                                      |
| `yaw`, `pitch`, `roll`                                             | Resting pose (radians). Default yaw −2.05, pitch −0.12.                                                                                                                                                                                                                                                                                                             |
| `track` (default true)                                             | Desktop only: turn toward the mouse.                                                                                                                                                                                                                                                                                                                                |
| `light` (0..1)                                                     | Strength of the blue rim light at this anchor.                                                                                                                                                                                                                                                                                                                      |
| `scroll` (default true), `scrollYaw` (0.28), `scrollPitch` (−0.14) | Touch devices: extra turn as the anchor scrolls up, eased in and reversible; each value is clamped to ±0.35 rad. Off with reduced motion.                                                                                                                                                                                                                           |
| `mobile: { … }`                                                    | Any of the above, merged in below 768 px.                                                                                                                                                                                                                                                                                                                           |

What the fit does not include: mouse tracking (± 0.62 rad yaw on desktop), the scroll turn on touch, and the entrance rotation. The horizontal position of the slot is part of the perspective correction; vertically the slot is treated as on-axis so the scale does not change while the page scrolls.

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

in the console; it replaces the resting pose of the first camera anchor in view (after the `mobile` merge) and updates live. `delete window.__ivCameraOverride` restores the anchor's own options. The code sits behind `import.meta.env.DEV` and is removed from production builds (checked: the string `__ivCameraOverride` does not occur in the built assets).

Bounds-fit makes the model larger than Phase 1 for the same `fill`: at the hero pose the silhouette covered only ~85 % of the sphere width (~50 % of its height). With the current hero options (`fill: 1.08` desktop, `1` phone) the projected box overflows the desktop slot by 8 %. Starting points for the study:

| Slot                        | Suggested options                                                                                       | Why                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Home hero, desktop          | `yaw: -2.55, pitch: -0.16, fill: 0.94, light: 0.2`                                                      | Matches the still (rendered at 0.92), so the still-to-3D cross-fade does not jump; keeps the gutter |
| Home hero, phone (`mobile`) | `yaw: -2.7, pitch: -0.1, fill: 1.04, offsetX: 0.07, offsetY: 0.02, scrollYaw: 0.28, scrollPitch: -0.14` | Lens turned toward the headline, body pushed slightly right and down: asymmetric, larger, sharp     |
| Home statement, desktop     | `yaw: -0.75, pitch: -0.08, fill: 0.86, light: 0.85`                                                     | Unchanged pose; slightly lower fill compensates the tighter fit                                     |

## Motion

- **Desktop (fine pointer):** unchanged. The camera turns toward the mouse (clamped to ± 0.62 rad yaw, ± 0.32 rad pitch), otherwise a slow patrol sweep (yaw ± 0.22 rad) and a light bob. On the home page it travels from the hero slot to the statement slot as the statement section reaches the viewport centre; anchors more than 1.7 viewport heights apart cut instead of flying across the page.
- **Touch (phones and tablets, `(pointer: coarse)`):** no pointer tracking (touch and pen events never steer it), no device-orientation tracking. A slower, smaller sweep (± 0.16 rad), the bob, and the scroll turn described above.
- **Reduced motion:** no sweep, bob, pointer tracking, scroll turn or entrance rotation; frames render on demand.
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

Dark metallic navy (`materials.orbBase` `#0c1e3a`, metalness 0.88, clearcoat 0.6), a faint cool Fresnel rim (`materials.orbRim` `#5b86bf` × 0.2) and gold glints only from the environment's warm strip in the clearcoat. Visible, never bright or glowing. Desktop uses five orbs, phones three; every orb renders in the transparent pass so presets can fade it.

Sections choose a layout with `data-orbs="<preset>"` (the `Section` component's `orbs` prop). The preset of the section at the viewport centre applies. Coordinates are documented in `src/three/orbPresets.js`; every preset keeps orbs clear of the header band (y + 2.8 s ≤ 0.8, deformation included) and puts large orbs behind display type or empty columns rather than body text.

| Preset      | Intended use                                                                    |
| ----------- | ------------------------------------------------------------------------------- |
| `hero`      | Home hero: large orb behind the headline, small ones at the edges               |
| `statement` | Dark editorial section or interior page hero (large orb on the left)            |
| `split`     | Dark two-column section (large orb on the right)                                |
| `light`     | Frosted off-white section; orbs only read as soft shapes through the blur       |
| `quiet`     | Dark section with dense text: orbs pushed to the edges (also the fallback name) |
| `finale`    | Closing call to action and the 404 (orb behind the centred heading)             |
| `interior`  | Interior pages: two (phone) or three (desktop) small orbs near the edges        |
| `off`       | No orbs: they drift outward and fade                                            |

A preset may list fewer orbs than are drawn; the others drift outward past the nearest side edge and fade.

**Idle stage.** When the preset is `off`, the orbs have faded, and no camera or emblem anchor is on or near the screen (the emblem's startup anchor counts while the intro asks for it), the frame loop stops (`data-loop="idle"`, R3F `frameloop: 'never'`) after a 1.2 s grace period. Scrolling, resizing, route changes and a 700 ms check wake it as soon as a preset needs orbs or an anchor comes near. Behind an opaque section it is `paused`; with a frosted section filling the screen it renders at ~15 fps.

## Fallback stills

`npm run render:fallback` renders the model with the same finish, lights and environment through `scripts/camera-fallback/`, **supersampled**: a 1600 px canvas at pixel ratio 2 (3200 × 3200 drawing buffer, MSAA on), read straight from the buffer, trimmed, padded so the model's bounds fill 92 % of the square, and downscaled with Lanczos.

| File                                      | Size        | Use                                                            |
| ----------------------------------------- | ----------- | -------------------------------------------------------------- |
| `public/images/camera-fallback-1600.webp` | 1600 × 1600 | New set: phones at 3× (a 304 px slot needs 912 px), desktop 2× |
| `public/images/camera-fallback-800.webp`  | 800 × 800   | New set: desktop 1×, phones at 2×                              |
| `public/images/camera-fallback.webp`      | 1200 × 1200 | Phase 1 name, same render (current `CameraSlot` srcset)        |
| `public/images/camera-fallback-600.webp`  | 600 × 600   | Phase 1 name, same render                                      |

Recommended `CameraSlot` source (owner: Frontend): `src="/images/camera-fallback-1600.webp"`, `srcSet="/images/camera-fallback-800.webp 800w, /images/camera-fallback-1600.webp 1600w"`, `width={1600} height={1600}`. The two Phase 1 names can be deleted after that switch.

The still shows whenever the live model is not on screen: no WebGL, a software renderer, a context loss, a failed GLB download, and while the live model loads (it then cross-fades to the 3D camera).

## Loading

The stage loads the GLB with three.js `GLTFLoader` from an effect (`src/three/loadCameraModel.js`), not through React Suspense, so a failed download sets `cameraModel: 'failed'` in the app store without raising a renderer error. The orbs and the 3D emblem keep running.

## Representation

The model is illustrative. It is not presented as a product manufactured, sold or installed by InnoVigil. The footer states that the 3D camera model is shown for illustration only.
