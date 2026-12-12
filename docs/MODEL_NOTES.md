# Supplied CCTV camera model: inspection and treatment

## Source file

| Item                  | Value                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Original              | `references/innovigil-camera (3).glb` (never modified)                                                                                                                    |
| Served copy           | `public/models/innovigil-camera.glb` (byte-identical, SHA-256 `BB7A4615…7373003`)                                                                                         |
| Format                | glTF 2.0 binary, 58,304 bytes, exported by Khronos glTF Blender I/O v4.5.48                                                                                               |
| Geometry              | One node (`Cube`, non-uniform scale `[0.3688, 1, 1]`), one mesh, 5 primitives, 788 vertices, 670 triangles                                                                |
| Texture               | One embedded 1024 × 1024 PNG (lens: black disc with a white catch-light), referenced as base colour and metallic-roughness on `Material.005`                              |
| Licence / attribution | **Unknown.** The file has no `asset.copyright` or `extras`. Source, licence and attribution must be confirmed before publication (checklist item `camera-model-licence`). |

## Orientation and bounds

- Bounding box (world, after the node scale): 8.60 × 5.01 × 3.23 units, centre (3.93, 1.44, 0). Bounding-sphere radius 5.23.
- The lens faces **+X**. The wall plate and mounting arm sit at −X; the sun hood is on +Y.
- At runtime the model is centred on its bounding-sphere centre and scaled to radius 1 (`prepareCameraModel` in `src/three/cameraModel.js`). Framing is then computed from the DOM anchor box (`useStageAnchor`) and the viewport aspect, so the whole sphere, and therefore the whole model, always fits the slot.

## Material treatment (runtime only)

The GLB's navy plastic materials were replaced at load time to suit the gunmetal art direction. Nothing is written back to the file.

| GLB material                      | Part                 | Runtime material                                                                                    |
| --------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------- |
| `Material.001` (navy, metal 0.42) | Sun hood, wall plate | `iv-gunmetal`: MeshPhysical `#41454b`, metalness 0.55, roughness 0.40, clearcoat 0.8, double-sided  |
| `Material.002` (light navy)       | Camera body, arm     | `iv-titanium`: MeshPhysical `#a9adb2`, metalness 0.62, roughness 0.36, clearcoat 0.45, double-sided |
| `Material.003` (red, emissive)    | Status LED           | `iv-signal-led`: emissive `#E50920`, slow pulse, not tone-mapped                                    |
| `Material.004` (dark navy)        | Lens bezel           | `iv-dark-chrome`: MeshPhysical `#0d0e10`, metalness 1, roughness 0.16                               |
| `Material.005` (textured)         | Lens glass           | Original texture kept; reflections boosted (envMapIntensity 1.8, roughness 0.08)                    |

Metalness is deliberately moderate: the model is flat-faced low poly, and fully metallic faces mirror one direction of the dark studio and read as flat black.

## Lighting

- Procedural studio environment (`src/three/StudioEnvironment.jsx`): Drei `<Environment>` with `<Lightformer>` softboxes, rendered once to a cube map. No HDR download.
- A key light follows the camera rig from the upper left. A small industrial-red rim light sits below and behind, and its strength changes per anchor (stronger in the statement section).
- ACES filmic tone mapping, exposure 1.05.

## Motion

- Slow patrol sweep (yaw ± 0.22 rad) and a light bob; on desktop with a fine pointer the camera turns toward the cursor (clamped to ± 0.62 rad yaw, ± 0.32 rad pitch).
- Home page: the camera rests in the hero slot, then travels to the statement slot as the statement section reaches the viewport centre, turning to face the text. Anchors more than 1.7 viewport heights apart cut instead of flying across the page.
- Reduced motion: no sweep, bob, pointer tracking or intro rotation.

## Fallback

`npm run render:fallback` renders the same model, materials and environment through `scripts/camera-fallback/` and writes transparent stills to `public/images/camera-fallback.webp` (1200 px) and `camera-fallback-600.webp`. These are used when WebGL is unavailable, when the renderer is software-only, after a context loss, if the GLB download fails, and while the live model is still loading (the still then cross-fades to the 3D camera).

## Loading

The stage loads the GLB with three.js `GLTFLoader` from an effect (`src/three/loadCameraModel.js`), not through React Suspense, so a failed download sets `cameraModel: 'failed'` in the app store without raising a renderer error. The orbs and the 3D emblem keep running.

## Representation

The model is illustrative. It is not presented as a product manufactured, sold or installed by InnoVigil. The hero caption reads "Illustrative 3D model" and the footer states that the 3D camera model is shown for illustration only.
