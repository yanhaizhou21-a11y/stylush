---
name: verify-studio-state
description: Formally verify Stylush studio layer-stack, undo/redo history, opacity clamping, and mask invariants via bounded exhaustive state-space exploration on src/state/studioStore.ts and src/core/layerStack.ts. Use whenever modifying layer actions, undo/redo history, opacity, reordering, or mask lifecycle.
---

# Verify Studio State

This skill verifies the state-machine and layer-stack invariants of Stylush's Zustand store (`src/state/studioStore.ts`) and pure stack helpers (`src/core/layerStack.ts`) using bounded exhaustive Breadth-First Search (BFS) over the real TypeScript store implementation.

## Tool Choice

- **Tool:** Bounded exhaustive TypeScript BFS model checker executed directly with `bun` (`scripts/verify-studio-state.ts`).
- **Why this tool:** `studioStore.ts` and `layerStack.ts` are pure TypeScript state transitions with synchronous actions and structured clones. Checking the real store code with `bun` requires zero extra dependencies, prevents model-to-code drift, and covers every reachable action sequence within the stated bounds.

## Coverage Record

- **Covered files:**
  - `src/state/studioStore.ts` (`openToolInStudio`, `openBlankStudio`, `addLayer`, `removeLayer`, `moveLayer`, `toggleLayerVisibility`, `setLayerOpacity`, `setLayerSeed`, `updateLayerParams`, `setLayerMask`, `undo`, `redo`)
  - `src/core/layerStack.ts` (`createLayer`, `cloneLayers`, `reorderLayers`)
- **Sync commit:** `526ef89`

Only advance the sync commit above after running the verifier and confirming it accurately reflects the modified code at the new commit.

## Properties Verified

| Property | Plain-language promise | Harm if broken |
| :--- | :--- | :--- |
| `SelectedLayerValid` | `selectedLayerId` is `null` when `layers` is empty, or always names an existing layer in `layers`. | Inspector controls and keyboard shortcuts target a deleted layer or crash. |
| `UniqueLayerIds` | Every layer in `layers` has a distinct `id`. | React key collisions, mask overwrites, and wrong-layer mutations. |
| `HistoryBounded` | `past` and `future` stacks never exceed 50 snapshots. | Unbounded memory growth during long slider or seed-variation sessions. |
| `OpacityClamped` | Every layer's `opacity` is finite and within `[0, 1]`. | Invalid `globalAlpha` values or broken layer compositing. |
| `UndoRedoRoundTrip` | When `past` is non-empty, `undo()` followed by `redo()` restores the exact `layers` array. | Lost user edits or inconsistent stack state after stepping through history. |
| `HistorySnapshotIsolation` | Editing current layer params or opacity without recording history never mutates snapshots stored in `past` or `future`. | Undo/redo silently shows edited values instead of historical states. |
| `ReorderPermutation` | `reorderLayers(layers, from, to)` preserves exact layer count and multiset of IDs for all valid and out-of-bounds indices. | Layers silently vanish or duplicate during drag/button reordering. |
| `NoOrphanMasks` | Every key in `masksByLayerId` belongs to a layer currently in `layers`. | Stale worker scan masks leak memory or attach to stale IDs after layer deletion. |
| `TemplateUndoAndBounds` | Overlay template settings clamp within safe bounds and round-trip cleanly across `undo()` and `redo()`. | Invalid template layout settings break canvas rendering or fail to revert on undo. |

## Bounds and Scope

- **Verified scope:**
  - Canonical BFS up to depth `4` and `<= 3` layers using representative effects (`halftone`, `dither`).
  - Exhaustive `reorderLayers` index sweep for `n = 0..4` and `from, to` in `[-1..n]`.
  - 60-step sequential history stress check for the 50-entry history cap.
  - Explicit race probe for late `setLayerMask` delivery after `removeLayer`.
- **Not covered:**
  - WebGL2 shader rendering (`src/effects/`), Canvas 2D compositing pixels (`src/core/renderer.ts`).
  - Browser `ImageBitmap` decoding, Comlink Web Worker message scheduling (`src/core/maskProvider.ts`), and IndexedDB preset persistence (`src/presets/`).

## Run the Verifier

Run from the repository root (`d:\PRJOCET\Stylush`):

```powershell
bun .agents/skills/verify-studio-state/scripts/verify-studio-state.ts
```

## Interpreting Output

- **`[PASS]`**: The property held across all explored canonical states / exhaustive inputs within bounds.
- **`[FAIL]` with `Counterexample: ...`**: Look at the exact action sequence printed.
  - **Real product bug:** A store action violated an invariant (for example, `OpacityClamped` failing because clamping was removed, or `NoOrphanMasks` failing because `setLayerMask` accepted a deleted `layerId`).
  - **Harness mismatch:** If an intentional product change renamed an action or changed signature/defaults, update `scripts/verify-studio-state.ts` and this `SKILL.md` together, re-verify, and update the sync commit.
