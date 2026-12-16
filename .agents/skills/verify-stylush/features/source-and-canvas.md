# Source and canvas

Source and canvas lets a designer switch between Blank/Gradient canvas backgrounds, bundled sample photos, and user-uploaded images without mutating the source image, and compare the original source against the rendered stack.

## Sub-features

- `source-blank` switches to Blank Canvas or Gradient Canvas and keeps `Blank` highlighted in the source bar.
- `source-samples` loads bundled genre demos (`Load sample image` combobox) or classic demos (`Poppy Field`, `Coastal Night`).
- `source-upload` decodes a local image file (`input[type="file"][accept="image/*"]`) into `masterSource` and `workingSource`.
- `source-compare` toggles original image comparison on the canvas stage without altering layer params.

## How to get to it (user POV)

- Open Studio on desktop (`>= 1024px`) with the `Looks` tab selected in `Studio panel tabs`.
- Click `Blank`, `Upload`, or open the `Load sample image` dropdown (`Samples`).
- On `Blank` canvas, switch to `Colours` tab to edit solid color, gradient stops, or aspect ratio.

## Driving it with browser

Preconditions:

- `doctor.ps1 -Port 4173` passes against `http://127.0.0.1:4173/`.
- Studio is open with the `Looks` tab active.

- **Load sample image.** Click combobox `Load sample image` (`aria-label="Load sample image"`) and choose `Poppy Field`. A toast `Loaded Poppy Field Demo` appears and the canvas renders the botanical photo.
- **Switch back to Blank Canvas.** Click button `Blank` in the `Looks` source bar. A toast `Loaded Blank Canvas (...)` or `Loaded Gradient Canvas` appears and `Blank` becomes selected.
- **Inspect canvas dimensions.** Read the dimension readout in the right `Inspector` header (for example `900×1200`) and render timing (`<n>ms`) after source change.
- **Proof.** Capture screenshot showing the loaded sample or Blank Canvas rendered on stage alongside the source bar state.

## Gotchas

- `Blank` and `Gradient` background updates sync asynchronously on `requestAnimationFrame`; wait a beat before asserting canvas pixel changes.
- File upload requires a valid `image/*` MIME type; non-image files show `Please select a valid image file (PNG, JPG, WEBP).` without replacing the current source.
- Loading a new source clears per-layer worker masks (`masksByLayerId`) and triggers a fresh worker rescan.
