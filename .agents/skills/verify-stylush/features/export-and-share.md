# Export and share

Export and share lets a designer export flattened raster images, layered PSD/SVG documents, or animated WebM loops from the immutable `masterSource`, or encode the current layer stack into a shareable URL hash.

## Sub-features

- `export-dialog` opens `Export Artwork` dialog with `PNG`, `JPEG`, `WebP`, `AVIF`, `PDF`, `PSD (Layered)`, `SVG (Layered)`, and `WebM`.
- `export-quick-png` triggers an immediate PNG export at the Inspector's selected `Export scale` (`1×`, `2×`, `4×`).
- `share-url-hash` encodes the active layer stack into `window.location.hash` and restores it when the URL is reopened.

## How to get to it (user POV)

- In Studio desktop top bar, click `Quick PNG`, `Export`, or `Share`.
- Inside `Export Artwork`, select a format, adjust scale (`1×` / `2×` / `4×`) or quality when supported, and trigger export.
- Reopen or reload the URL after `Share` updates `window.location.hash`.

## Driving it with browser

Preconditions:

- `doctor.ps1 -Port 4173` passes against `http://127.0.0.1:4173/`.
- Studio is open with at least one visible layer and a loaded `masterSource` (Blank Canvas or sample photo).

- **Open Export dialog.** Click button `Export` in the top bar. Dialog `Export Artwork` (`role="dialog"`, `aria-labelledby="export-dialog-title"`) opens showing pixel dimensions and layer count.
- **Inspect format options.** Select `PSD (Layered)` and `SVG (Layered)` inside the dialog and verify scale/quality controls adjust to format capabilities. Close via button `Close export dialog` (`aria-label="Close export dialog"`) or `Escape`.
- **Share preset URL.** Click button `Share` in the top bar. `window.location.hash` updates to a non-empty preset hash and a toast (`Copied shareable preset URL` or `Updated URL hash`) appears.
- **Restore from URL hash.** Reload the page at the shared `http://127.0.0.1:4173/<hash>` URL. Stylush opens directly in Studio with toast `Restored preset from URL` and the matching layer stack.
- **Proof.** Capture screenshot of `Export Artwork` dialog and record the restored `window.location.hash` + toast on reload.

## Gotchas

- `Export` and `Quick PNG` require both `masterSource` and `workingSource` to be initialized; wait for initial canvas load before clicking.
- `AVIF` export falls back to `PNG` on browsers without `OffscreenCanvas.convertToBlob({ type: 'image/avif' })` support and shows `Browser fell back to PNG (...)`.
- Clipboard writes may fail in headless/unfocused contexts; `Share` still updates `window.location.hash` and shows `Updated URL hash`.
