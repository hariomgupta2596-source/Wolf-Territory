# Wolf Territory — Asset Library

Everything needed to build the **Wolf Territory** site: HD photography of wolves and their
world, transparent/vector artwork, CC0 PBR textures and 3D models for the Three.js game,
stock b-roll footage, wolf audio, and a project icon set.

Every file here is **free to use**. [`CREDITS.md`](CREDITS.md) lists the licence and author
of each one, and [`manifest.json`](manifest.json) is the machine-readable index.

---

## Contents

| Folder | What's inside | Typical use |
| --- | --- | --- |
| `photos/wolf/` | Grey, arctic, tundra and timber wolf photography | Hero, gallery, species pages |
| `photos/prey/` | Red deer, moose, roe deer, white-tail, hare, bison | "What wolves hunt" sections |
| `photos/landscape/` | Aurora, taiga, snowy forest, tundra, river valleys, tracks | Section backgrounds, atmosphere |
| `photos/education/` | Range maps, skulls, skeletons, subspecies charts | "Everything about wolves" reference content |
| `video/coverr/` | Stock b-roll clips | Hero background video, section loops |
| `video/mixkit/` | Stock b-roll clips | Extra coverage — wildlife, weather, landscapes |
| `video/thumbs/` | Poster-frame JPEGs for every clip | `<video poster="…">`, cards, previews |
| `audio/howl/` | Wolf howls, barks and growls | In-game action feedback |
| `audio/ambience/` | Forest, wind, river and night ambience | Background soundscape |
| `textures/` | CC0 PBR textures (albedo / normal / ARM) | Terrain, rock, bark, snow in the 3D world |
| `textures/_hdri/` | Radiance `.hdr` skies + tonemapped previews | Image-based lighting, skyboxes |
| `models/` | glTF 3D models: trees, shrubs, rocks, stumps | Scenery in the Three.js valley |
| `brand/` | Wolf mark, favicon and horizontal logo | Navbar, tab icon, social cards |
| `icons/` | 24-icon line set (`wolf-icons.svg`) | UI buttons — replaces emoji |
| `svg/` | Vector art from Wikimedia Commons | Decorative silhouettes, diagrams |

`manifest.json` is the index: each entry carries `path`, `category`, `bytes`, `license`,
`author`, `source` and an `integrity` field.

---

## Using the 3D assets

### Textures

Each texture folder holds a matched PBR set:

```
textures/forest_floor/forest_floor_diffuse_1k.jpg   ← colour / albedo
textures/forest_floor/forest_floor_nor_gl_1k.jpg    ← normal map (OpenGL convention)
textures/forest_floor/forest_floor_arm_1k.jpg       ← R=AO  G=Roughness  B=Metalness
```

```js
const loader = new THREE.TextureLoader();
const map      = loader.load('assets/textures/forest_floor/forest_floor_diffuse_1k.jpg');
const normal   = loader.load('assets/textures/forest_floor/forest_floor_nor_gl_1k.jpg');
const arm      = loader.load('assets/textures/forest_floor/forest_floor_arm_1k.jpg');

map.colorSpace = THREE.SRGBColorSpace;

const material = new THREE.MeshStandardMaterial({
    map,
    normalMap: normal,
    roughnessMap: arm,                 // green channel
    metalnessMap: arm,                 // blue channel
    aoMap: arm                         // red channel
});
```

> The **`arm`** pack combines ambient occlusion, roughness and metalness into one RGB image —
> one texture fetch instead of three. Wire the same texture to `roughnessMap`, `metalnessMap`
> and `aoMap`.

### HDRIs

```js
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

new RGBELoader()
    .load('assets/textures/_hdri/forest_slope_1k.hdr', (hdr) => {
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        scene.environment = hdr;
        scene.background  = hdr;   // or keep a flat colour for a softer look
    });
```

### Models

`models/<name>/` holds `<name>_1k.gltf`, its `.bin` buffer and the referenced textures.

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

new GLTFLoader().load('assets/models/pine_tree_01/pine_tree_01_1k.gltf', (gltf) => {
    scene.add(gltf.scene);
});
```

---

## Sizes and optimisation

The library is deliberately **source-quality**: full-resolution photos and un-decimated
3D meshes. That makes it large. Before going to production:

1. **Photos** — re-encode to WebP/AVIF and downscale to the largest size actually displayed.
   A content photo rarely needs more than 1600 px on the long edge.
2. **Video** — the clips are 720p H.264. For a hero background encode to ~1080p WebM/VP9 at
   a low bitrate, and always ship a `poster` frame from `video/thumbs/`.
3. **Models** — the glTF meshes are high-poly. Run them through
   [gltf-transform](https://gltf-transform.dev/) before shipping:

   ```bash
   npx gltf-transform optimize input.gltf output.glb --texture-size 1024 --simplify
   ```

4. **Textures** — 1K is right for the valley. Only promote a texture to 2K if it is a large
   hero surface.

> **Git note:** this folder holds hundreds of MB of binary files. If the repository feels
> slow, track `assets/**` with [Git LFS](https://git-lfs.com/), or add the heaviest
> subfolders to `.gitignore` and fetch them with the scripts below.

---

## Rebuilding or extending the library

The downloads are fully scripted and idempotent — re-running skips files that already exist.

```powershell
# from the project root
powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-polyhaven.ps1   # CC0 textures / HDRIs / models
powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-wikimedia.ps1   # photos / SVG / audio
powershell -NoProfile -ExecutionPolicy Bypass -File tools\fetch-video.ps1       # b-roll  (-MaxClips 40 for more)
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-index.ps1       # manifest.json + CREDITS.md + verify
```

Want more of something?

- **More b-roll** — `tools\fetch-video.ps1 -MaxClips 60`
- **More textures** — add Poly Haven asset ids to `$textures` in `tools\fetch-polyhaven.ps1`
  (browse the catalogue at <https://polyhaven.com/textures>)
- **More photos** — add a row to the `$jobs` array in `tools\fetch-wikimedia.ps1`; the query
  syntax is Wikimedia Commons search (`filetype:bitmap`, `filetype:audio`, …)

`tools\build-index.ps1` re-checks every file's magic bytes against its extension, so a
truncated or HTML-error download is reported rather than silently shipped.

---

## Licensing in one line

- **Poly Haven** — CC0, no attribution required.
- **Coverr / Mixkit** — free for commercial use, no attribution required.
- **Wikimedia Commons** — CC BY and CC BY-SA files *do* require credit; authors are listed in
  [`CREDITS.md`](CREDITS.md).
- **`brand/`, `icons/`** — original work created for this project.
